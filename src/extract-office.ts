import {crc32} from 'node:zlib'
import {SaxesParser,type SaxesTagPlain} from 'saxes'
import {fromBufferPromise, type Entry} from 'yauzl'
import {MAX_PARTS, MAX_SECTION, Rows, Sections, columnIndex, decodeText, guard} from './extract-sections.ts'

const MAX_XML=8_000_000
const formatError='Não consegui ler a estrutura do documento. Exporte uma cópia sem senha ou use PDF.'
const sizeWarning='Este documento excede o limite de leitura local. Divida em arquivos menores ou exporte um intervalo.'
const missingText='Sem texto legível. Confira as imagens ou transcreva o trecho relevante.'
type Files=Map<string,string>

// Não há extração para disco. Somente as partes de texto necessárias são descomprimidas.
async function parts(ext:string,bytes:Buffer,out:Sections):Promise<Files>{
  const zip=await fromBufferPromise(bytes,{lazyEntries:true,strictFileNames:true,validateEntrySizes:true,autoClose:false})
  const pick=ext==='docx'?/^word\/document\.xml$/:
    ext==='pptx'?/^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml)$/:
    /^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/sheet\d+\.xml|sharedStrings\.xml|styles\.xml)$/
  try{
    guard(zip.entryCount<=1800,sizeWarning)
    const selected:Entry[]=[], files:Files=new Map(), names=new Set<string>()
    let sum=0,xmlSize=0
    for await(const e of zip.eachEntry()){
      const name=e.fileName
      guard(!names.has(name.toLowerCase())&&!name.includes('\0')&&name.length<=400&&!e.isEncrypted(),formatError)
      names.add(name.toLowerCase())
      sum+=e.uncompressedSize
      guard(sum<=65_000_000&&e.uncompressedSize<=24_000_000&&e.uncompressedSize<=Math.max(100_000,e.compressedSize*250),sizeWarning)
      if(/vbaProject|activeX|embeddings|connections|externalLinks/i.test(name))
        out.warnings.add('Macros, objetos incorporados ou conexões externas foram ignorados.')
      if(/comments|notesSlides|\/notesMasters\//i.test(name))out.warnings.add('Comentários e notas privadas ficaram de fora da leitura.')
      if(!pick.test(name))continue
      xmlSize+=e.uncompressedSize
      guard(e.uncompressedSize<=MAX_XML&&xmlSize<=24_000_000,sizeWarning)
      guard(e.canDecodeFileData(),formatError)
      selected.push(e)
    }
    for(const entry of selected){
      const stream=await zip.openReadStreamPromise(entry)
      const chunks:Buffer[]=[]
      let count=0
      for await(const chunk of stream){
        count+=chunk.length
        guard(count<=entry.uncompressedSize&&count<=MAX_XML,sizeWarning)
        chunks.push(chunk)
      }
      const body=Buffer.concat(chunks)
      guard(count===entry.uncompressedSize&&crc32(body)===entry.crc32,formatError)
      files.set(entry.fileName,decodeText(body))
    }
    return files
  }finally{zip.close()}
}

type Visit={open?:(name:string,tag:SaxesTagPlain)=>void,close?:(name:string)=>void,text?:(name:string,s:string)=>void}
const local=(name:string)=>name.slice(name.lastIndexOf(':')+1)
const attr=(t:SaxesTagPlain,k:string)=>t.attributes[k]??Object.entries(t.attributes).find(([key])=>local(key)===k)?.[1]??''
const yes=(s:string)=>['1','true','on'].includes(s)

// Não resolve entidades externas, DTD, referências remotas ou outras partes do pacote.
function xml(source:string|undefined,root:string,visitor:Visit){
  guard(source&&source.length<=MAX_XML,formatError)
  const reader=new SaxesParser({xmlns:false})
  const stack:string[]=[]
  let events=0
  reader.on('doctype',()=>guard(false,'O XML contém uma declaração não permitida. Salve uma cópia limpa antes de tentar de novo.'))
  reader.on('opentag',t=>{
    guard(stack.length<90&&++events<=300_000&&Object.keys(t.attributes).length<=200,sizeWarning)
    const name=local(t.name)
    guard(stack.length>0||name===root,formatError)
    stack.push(name)
    visitor.open?.(name,t)
  })
  reader.on('closetag',()=>visitor.close?.(stack.pop()!))
  const text=(s:string)=>visitor.text?.(stack.at(-1)!,s)
  reader.on('text',text)
  reader.on('cdata',text)
  reader.write(source).close()
}

function word(files:Files,out:Sections){
  let block='',para=0,start=1,run='',line='',style='',hidden=false,discard=0,table=0,cell=0,row=0
  const flush=(last:number)=>{
    if(block.trim())out.add('Parágrafos '+start+'–'+last,block)
    block=''
    start=last+1
  }
  xml(files.get('word/document.xml'),'document',{
    open(k,t){
      if(discard){discard++;return}
      if(['del','moveFrom','drawing','pict','object','instrText','altChunk','txbxContent','fldSimple'].includes(k)){
        discard=1
        out.warnings.add('Objetos, campos, conteúdo excluído e elementos ancorados foram ignorados.')
        return
      }
      if(k==='tbl'){
        table++
        row=0
        out.warnings.add('Tabela lida por linha e célula. Confira células mescladas e cabeçalhos no documento.')
      }
      if(k==='tr'){row++;cell=0}
      if(k==='tc')cell++
      if(k==='p'){para++;line='';style=''}
      if(k==='pStyle')style=attr(t,'val')
      if(k==='r'){run='';hidden=false}
      if(['vanish','webHidden'].includes(k)&&!['false','0','off'].includes(attr(t,'val'))){
        hidden=true
        out.warnings.add('Partes ocultas foram ignoradas.')
      }
      if(k==='tab')run+='\t'
      if(k==='br'||k==='cr')run+='\n'
    },
    text(k,s){if(k==='t'&&!discard)run+=s},
    close(k){
      if(discard){discard--;return}
      if(k==='r'&&!hidden)line+=run
      if(k==='tbl')row=cell=0
      if(k!=='p'||!line.trim())return
      if(block&&(block.length+line.length>5500||para-start>=15||/heading|title|t[ií]tulo/i.test(style)))flush(para-1)
      block+=(cell?'Tabela '+table+' · L'+row+' C'+cell+' · ':'')+line.trim()+'\n'
    }
  })
  flush(para)
}

function links(files:Files,directory:string,base:string,out:Sections){
  const map=new Map<string,string>()
  xml(files.get(directory+'/_rels/'+base+'.xml.rels'),'Relationships',{
    open(k,t){
      if(k!=='Relationship')return
      if(attr(t,'TargetMode')==='External'){
        out.warnings.add('Links externos não foram abertos.')
        return
      }
      const target=attr(t,'Target')
      const full=target.startsWith('/')?target.slice(1):directory+'/'+target.replace(/^\.\//,'')
      const key=attr(t,'Id')
      guard(key&&!map.has(key),formatError)
      map.set(key,full)
    }
  })
  return map
}

function presentation(files:Files,out:Sections){
  const rels=links(files,'ppt','presentation',out)
  const order:string[]=[]
  let list=false
  xml(files.get('ppt/presentation.xml'),'presentation',{
    open(k,t){
      if(k==='sldIdLst')list=true
      if(k==='sldId'&&list){
        const id=Object.entries(t.attributes).find(([key])=>key.endsWith(':id'))?.[1]??''
        const path=rels.get(id)
        guard(path&&/^ppt\/slides\/slide\d+\.xml$/.test(path)&&!order.includes(path),formatError)
        order.push(path)
      }
    },
    close(k){if(k==='sldIdLst')list=false}
  })
  for(const [index,path] of order.entries()){
    if(out.full){out.overflow();break}
    let text='',show=true,skip=false,chunk='',row=0,cell=0
    xml(files.get(path),'sld',{
      open(k,t){
        if(k==='sld')show=!['false','0','off'].includes(attr(t,'show'))
        if(k==='sp'){skip=false;chunk=''}
        if(k==='cNvPr'&&yes(attr(t,'hidden'))){skip=true;out.warnings.add('Objetos ocultos foram ignorados.')}
        if(k==='tbl')row=0
        if(k==='tr'){row++;cell=0}
        if(k==='tc')chunk+='L'+row+' C'+(++cell)+' · '
        if(k==='br')chunk+='\n'
      },
      text(k,s){if(k==='t'&&!skip)chunk+=s},
      close(k){
        if(k==='p')chunk+='\n'
        if(k==='sp'||k==='graphicFrame'){if(!skip)text+=chunk;skip=false;chunk=''}
      }
    })
    if(show)out.add('Slide '+(index+1)+' de '+order.length,text,text.trim()?'':missingText)
    else out.warnings.add('Slides ocultos foram ignorados.')
  }
  out.warnings.add('Confira a ordem dos blocos no slide. Elementos puramente visuais não foram interpretados.')
}

function readStrings(source:string|undefined){
  const values:string[]=[]
  if(!source)return values
  let value='',phonetic=false
  xml(source,'sst',{
    open(k){if(k==='si')value='';if(k==='rPh')phonetic=true},
    text(k,s){if(!phonetic&&k==='t')value+=s},
    close(k){
      if(k==='rPh')phonetic=false
      if(k==='si')values.push(value)
    }
  })
  return values
}

function readStyles(source:string|undefined){
  const codes=new Map<number,string>()
  const styles:number[]=[]
  if(source){
    let active=false
    xml(source,'styleSheet',{
      open(k,t){
        if(k==='numFmt')codes.set(Number(attr(t,'numFmtId')),attr(t,'formatCode'))
        if(k==='cellXfs')active=true
        if(active&&k==='xf')styles.push(Number(attr(t,'numFmtId')))
      },
      close(k){if(k==='cellXfs')active=false}
    })
  }
  return (text:string,style:number)=>{
    const id=styles[style]??0
    const code=codes.get(id)??''
    if(!id||!text)return text
    if(code===';;;')return ''
    if(id===9||id===10||/^[#,0.]+%$/.test(code)){
      const n=Number(text)*100
      if(Number.isFinite(n))return Number(n.toPrecision(12))+'%'
    }
    if((id>=14&&id<=22)||(id>=45&&id<=47))return text+' (data/hora em número de série)'
    if(code)return text+' (formato '+code.slice(0,64)+')'
    return text
  }
}
function spreadsheet(files:Files,out:Sections){
  const rels=links(files,'xl','workbook',out)
  const order=new Map<string,string>()
  xml(files.get('xl/workbook.xml'),'workbook',{
    open(k,t){
      if(k!=='sheet')return
      if(['hidden','veryHidden'].includes(attr(t,'state'))){
        out.warnings.add('Planilhas ocultas foram ignoradas.')
        return
      }
      const path=rels.get(attr(t,'id'))
      if(!path||!/^xl\/worksheets\/sheet\d+\.xml$/.test(path)){
        out.warnings.add('Uma aba sem tabela compatível ficou fora da leitura.')
        return
      }
      guard(!order.has(path),formatError)
      order.set(path,attr(t,'name')||'Planilha '+(order.size+1))
    }
  })
  const strings=readStrings(files.get('xl/sharedStrings.xml'))
  const format=readStyles(files.get('xl/styles.xml'))
  for(const [path,sheet] of order){
    if(out.full){out.overflow();break}
    const rows=new Rows(sheet,out)
    const hidden=new Set<number>(), cells=new Map<number,string>()
    let column=0,n=0,hiddenRow=false,v='',formula=false,kind='',style=0,expanded=0
    xml(files.get(path),'worksheet',{
      open(k,t){
        if(k==='col'&&yes(attr(t,'hidden'))){
          const a=Number(attr(t,'min')),b=Number(attr(t,'max'))
          guard(Number.isInteger(a)&&Number.isInteger(b)&&a>0&&b>=a&&b<=16_384,formatError)
          guard(expanded+(b-a+1)<=100_000,sizeWarning)
          expanded+=b-a+1
          for(let i=a;i<=b;i++)hidden.add(i)
        }
        if(k==='row'){
          const next=Number(attr(t,'r'))||n+1
          guard(Number.isInteger(next)&&next>n&&next<=1_048_576,formatError)
          n=next
          hiddenRow=yes(attr(t,'hidden'))
          if(hiddenRow||hidden.size)out.warnings.add('Linhas ou colunas ocultas foram ignoradas.')
          cells.clear()
          column=0
          expanded=0
        }
        if(k==='c'){
          const ref=attr(t,'r')
          if(ref){
            const pair=ref.match(/^([A-Z]{1,3})(\d+)$/)
            guard(pair&&Number(pair[2])===n,formatError)
            column=columnIndex(pair[1])
          }else column++
          guard(column<=16_384,formatError)
          kind=attr(t,'t')
          style=Number(attr(t,'s'))
          v=''
          formula=false
        }
        if(k==='f')formula=true
        if(k==='mergeCell')out.warnings.add('Há células mescladas. Confira os intervalos e cabeçalhos no original.')
      },
      text(k,s){if(k==='v'||(k==='t'&&kind==='inlineStr'))v+=s},
      close(k){
        if(hiddenRow||out.full)return
        if(k==='row')rows.add(n,cells)
        if(k!=='c'||hidden.has(column))return
        if(formula){
          if(!v.trim()){
            out.warnings.add('Há fórmulas sem resultado salvo. Recalcule no arquivo de origem se precisar dessas células.')
            return
          }
          out.warnings.add('Valores de fórmulas são os últimos resultados salvos. Não houve recálculo.')
        }
        if(!v.trim())return
        if(kind==='s'){
          const index=Number(v)
          guard(Number.isInteger(index)&&index>=0&&index<strings.length,formatError)
          v=strings[index]
        } else if(kind==='b')v=v==='1'?'TRUE':'FALSE'
        else if(kind==='e'){out.warnings.add('Células com erro ficaram fora da leitura.');return}
        else if(!kind||kind==='n')v=format(v,style)
        expanded+=v.length+8
        guard(expanded<=MAX_SECTION*2,sizeWarning)
        if(v.trim())cells.set(column,v)
      }
    })
    rows.flush()
  }
  out.warnings.add('Confira datas, moedas e unidades. Valores numéricos podem aparecer sem a formatação da planilha.')
}

export async function office(ext:string,bytes:Buffer,out:Sections){
  const files=await parts(ext,bytes,out)
  if(ext==='docx')word(files,out)
  else if(ext==='pptx')presentation(files,out)
  else spreadsheet(files,out)
}
