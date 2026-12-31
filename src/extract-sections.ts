import type { DocumentExtraction, DocumentSection } from './extract.ts'

export class ReadIssue extends Error {}
export function guard(valid:unknown, reason:string):asserts valid {
  if(!valid)throw new ReadIssue(reason)
}
export function decodeText(data:Uint8Array):string {
  const charset = data[0]===0xFF&&data[1]===0xFE?'utf-16le':data[0]===0xFE&&data[1]===0xFF?'utf-16be':'utf-8'
  let text=''
  try { text=new TextDecoder(charset,{fatal:true}).decode(data) }
  catch { throw new ReadIssue('Não reconheci a codificação do texto. Exporte como UTF-8 e tente de novo.') }
  guard(!text.includes('\0'),'O arquivo contém dados binários. Exporte como texto UTF-8 ou confira a extensão.')
  return text.replace(/\r\n?/g,'\n')
}

export const MAX_PARTS=80, MAX_SECTION=24_000, MAX_TEXT=120_000
export class Sections {
  sections: DocumentSection[]=[]
  warnings=new Set<string>()
  private textSize=0
  private previewSize=0
  get full(){return this.sections.length>=MAX_PARTS||this.textSize>=MAX_TEXT}
  get canPreview(){return this.previewSize<980_000}
  overflow(){this.warnings.add('Leitura parcial. Para consultar o restante, divida o arquivo em partes menores.')}
  add(locator:string, text:string, warning?:string, preview?:string){
    if (this.full){this.overflow();return}
    const cleaned=text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,' ').trim()
    const cap=Math.min(MAX_SECTION,MAX_TEXT-this.textSize)
    const part:DocumentSection={locator:locator.replace(/[\x00-\x1f]/g,' ').slice(0,160),text:cleaned.slice(0,cap).replace(/[\uD800-\uDBFF]$/,'')}
    this.textSize+=part.text.length
    if(cleaned.length>cap){
      warning=[warning,'Trecho cortado no limite de leitura. Confira o original.'].filter(Boolean).join(' ')
      this.overflow()
    }
    if (warning)part.warning=warning
    if(preview){
      if(preview.length+this.previewSize<=1_000_000){
        this.previewSize+=preview.length
        part.preview=preview
      }else this.warnings.add('O arquivo atingiu o limite de miniaturas locais.')
    }
    this.sections.push(part)
  }
  finish():DocumentExtraction {
    guard(this.sections.length,'Nenhum trecho legível. Confira o arquivo ou cole um trecho na tela de materiais.')
    return {sections:this.sections, warnings:Array.from(this.warnings)}
  }
}

// Mantém as linhas originais para que uma citação seja localizável mesmo após divisão por título.
export function plain(text:string,markdown:boolean,out:Sections){
  if(text.length>300_000){text=text.slice(0,300_000);out.overflow()}
  const lines=text.split('\n')
  let first=1,block='',title=''
  const emit=(end:number)=>{
    if (block.trim())out.add((title?title+' · ':'')+'Linhas '+first+'–'+end,block)
    first=end+1
    block=''
  }
  for(let i=0;i<lines.length;i++){
    if(out.full){out.overflow();break}
    const line=lines[i]
    const heading=markdown?line.match(/^ {0,3}#{1,6}[ \t]+(.+)/)?.[1]:undefined
    if(heading || block.length+line.length>6000 || (block.length>=1400&&!line.trim()))emit(i)
    if(heading)title=heading.trim().slice(0,96)
    if(line.length>MAX_SECTION) {
      for(let j=0;j<line.length;j+=MAX_SECTION) out.add('Linha '+(i+1)+' · Parte '+(1+j/MAX_SECTION),line.slice(j,j+MAX_SECTION))
      first=i+2
    }else block+=(block?'\n':'')+line
  }
  emit(lines.length)
}

export function columnIndex(value:string) {
  let index=0
  for(const char of value)index=index*26+char.charCodeAt(0)-64
  return index
}
export function columnName(index:number){
  let name=''
  for(let k=index;k>0;k=Math.floor((k-1)/26))name=String.fromCharCode(65+(k-1)%26)+name
  return name
}

// Os intervalos conservam as coordenadas. Células vazias nunca deslocam o valor seguinte.
export class Rows {
  private start=0
  private end=0
  private left=Infinity
  private right=0
  private lines=''
  sheet:string
  out:Sections
  constructor(sheet:string,out:Sections){this.sheet=sheet;this.out=out}
  add(n:number,values:Map<number,string>){
    if (!values.size)return
    const line=Array.from(values,([c,value])=>columnName(c)+n+'='+value.trim().replace(/[\r\n]+/g,' ↵ ')).join(' | ')
    if (this.lines.length && (this.lines.length+line.length>5500 || n-this.start>=30))this.flush()
    if(this.out.full){this.out.overflow();return}
    this.start ||= n
    this.end=n
    for (const c of values.keys()){
      this.left=Math.min(this.left,c)
      this.right=Math.max(this.right,c)
    }
    this.lines+=line+'\n'
  }
  flush(){
    if(!this.lines)return
    this.out.add(this.sheet+' · '+columnName(this.left)+this.start+':'+columnName(this.right)+this.end,this.lines)
    this.start=this.end=this.right=0
    this.left=Infinity
    this.lines=''
  }
}

export function csv(input:string,out:Sections) {
  const bracket='Dados CSV'
  const rows=new Rows(bracket,out)
  let quote=false
  const candidates=new Map([[';',0],[',',0],['\t',0]])
  for(const char of input){
    if(char==='"')quote=!quote
    if(char==='\n'&&!quote)break
    if(!quote&&candidates.has(char))candidates.set(char,candidates.get(char)!+1)
  }
  const sep=[...candidates.entries()].sort((a,b)=>b[1]-a[1])[0][0]
  let row=1,col=1,value='',quoted=false,closed=false
  const cells=new Map<number,string>()
  for(let i=0;i<=input.length;i++){
    if(out.full){out.overflow();break}
    const c=i===input.length?'\n':input[i]
    if(quoted){
      if(c!=='"')value+=c
      else if(input[i+1]==='"'){value+='"';i++}
      else {quoted=false;closed=true}
    }else if(c===sep||c==='\n'){
      guard(col<=16_384,'O CSV ultrapassa 16.384 colunas. Selecione um intervalo menor.')
      if(value.trim()){
        if(value.trimStart().startsWith('='))out.warnings.add('Fórmulas do CSV são texto literal e não foram calculadas.')
        cells.set(col,value)
      }
      value='';closed=false;col++
      if(c==='\n'){
        rows.add(row++,cells)
        cells.clear()
        col=1
      }
    }else if(c==='"'&&!value&&!closed)quoted=true
    else {
      guard(!closed||c===' ','O CSV contém aspas ou separadores inconsistentes. Revise o arquivo.')
      value+=c
    }
    guard(value.length<=MAX_SECTION,'O CSV tem uma célula muito extensa. Separe os trechos.')
  }
  guard(!quoted,'O CSV contém aspas sem fechamento. Revise o arquivo.')
  rows.flush()
}
