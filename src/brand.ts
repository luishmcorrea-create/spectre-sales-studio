import type { Art, Asset, Media } from './types.ts'

// Check the envelope before loading a local font in the browser. The OpenType
// sanitizer in the rendering engine still needs to validate the actual tables.
export function validWoff2(data:Uint8Array){
  if(data.byteLength<=48||data.byteLength>2000000)return false
  const d=new DataView(data.buffer,data.byteOffset,data.byteLength)
  const tables=d.getUint16(12),expanded=d.getUint32(16),compressed=d.getUint32(20)
  return d.getUint32(0)===0x774f4632&&[0x00010000,0x4f54544f].includes(d.getUint32(4))&&
    d.getUint32(8)===data.byteLength&&tables>0&&tables<=128&&d.getUint16(14)===0&&
    expanded>=12+16*tables&&expanded<=12000000&&compressed>0&&compressed<=data.byteLength-48
}

// Shared by the editor and the approval gate. Only explicit declarations in
// enabled manuals are compared. A color sampled from an image is never a rule.
export type BrandConflict = {
  key:string, source:string, label:string, current:string, expected:string,
  change?:Partial<Art>, advice?:string, checkFont?:boolean
}
type Tone='light'|'dark'
type Rule={field:0|1|2,value:string}|{field:'tone',value:Tone}|{field:'background',value:'fixed'}|
  {field:'font',value:Art['font']}|{field:'logo',value:'yes'|'no'}|{field:'photos',value:'no'}
const labels=['Fundo-base','Texto','Destaque']
const roleColors=[
  /\b(?:fundo|papel|fondo|background|paper)\b/,
  /\b(?:texto|tinta|text|ink)\b/,
  /\b(?:destaque|acento|enfase|accent|highlight)\b/
]

export function guideRules(text:string):Rule[]{
  const normalized=text.slice(0,12000).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  const rules:Rule[]=[]
  const add=(rule:Rule)=>{
    if(!rules.some(x=>x.field===rule.field&&x.value===rule.value))rules.push(rule)
  }
  // Preserve multiple declarations, including two contradictory manuals.
  for(const piece of normalized.split(/[\n.;,|]/)){
    const line=piece.replace(/[*_"'`{}]/g,' ').replace(/\s+/g,' ').trim()
    if(!line)continue
    if(/\b(?:sem|nao (?:usar|utilizar|incluir)|proibido usar|sin|no(?: usar)?|without)\s+(?:fotos?|fotografias?|photos?|photography)\b(?! (?:de |do |da |of ))/.test(line)||
      /\b(?:fotos|fotografias|photos)\s*:\s*(?:false|nao|no|proibidas)\b/.test(line)){
      add({field:'photos',value:'no'})
    }
    if(/\b(?:sem|sin|no|without|nao usar)\s+(?:o |el )?logo(?:tipo)?\b/.test(line))add({field:'logo',value:'no'})
    else if(/\blogo(?:tipo)?\s+(?:oficial\s+)?(?:obrigatorio|obligatorio|required)\b/.test(line))add({field:'logo',value:'yes'})
    if(/\b(?:sem inversao|nao inverter|sin inversion|no invertir|never invert)\s+(?:d[ae]s? |as |o |el |the )?(?:fundos?|fondos?|backgrounds?|cores|colou?rs?|colores)\b/.test(line)){
      add({field:'background',value:'fixed'})
    }
    if(/\b(?:evitar|nao|nunca|proibid[ao]s?|avoid|never|no usar)\b/.test(line))continue
    if(roleColors[0].test(line)&&
      /\b(?:tod[oa]s (?:[oa]s |las |los )?(?:paginas|slides|diapositivas)|cada (?:pagina|slide|diapositiva)|all (?:pages|slides)|every (?:page|slide)|fixo|fijo|fixed|sempre|siempre|always)\b/.test(line)){
      add({field:'background',value:'fixed'})
    }
    let start=0
    for(const match of line.matchAll(/#[a-f0-9]{6}\b/g)){
      const before=line.slice(start,match.index).slice(-40)
      start=match.index+match[0].length
      const roles=roleColors.map(regex=>before.search(regex))
      const closest=Math.max(...roles)
      if(closest>=0)add({field:roles.indexOf(closest) as 0|1|2,value:match[0].toUpperCase()})
    }
    if(!line.includes('#')){
      if(/\b(?:fundo|papel|fondo)\s*:?\s*(?:claro|branco|blanco)\b|\blight background\b/.test(line))add({field:'tone',value:'light'})
      if(/\b(?:fundo|papel|fondo)\s*:?\s*(?:escuro|preto|oscuro|negro)\b|\bdark background\b/.test(line))add({field:'tone',value:'dark'})
    }
    if(/\b(?:sem serifa|sin serifas?|sans[ -]?serif|(?:font|fonte|tipografia)\s*:?\s*sans)\b/.test(line))add({field:'font',value:'sans'})
    else if(/\b(?:com serifa|con serifas?|serifada|(?:font|fonte|tipografia|titles?|titulos?)\s*:?\s*serif|serif font)\b/.test(line))add({field:'font',value:'serif'})
    // Bounded cost even on a pasted token dictionary. Alert in the UI that
    // this comparison always needs to be supplemented by a human reading.
    if(rules.length>=24)break
  }
  return rules.slice(0,24)
}

function tone(hex:string):Tone {
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
  return (.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2])>=145?'light':'dark'
}
export function activeGuides(media?:Media):Asset[] {
  return media?.assets.filter(a=>a.role==='identity'&&!!a.text&&media.guides?.includes(a.id))??[]
}

// Private, inspectable projection for ativos.json. Expose permissions for the
// approved composition, not a claim about past transmissions to any provider.
export function brandAudit(media:Media|undefined,art:Art) {
  const guides=activeGuides(media)
  const conflicts=brandConflicts(media,art)
  const visible=media&&(!art.images||art.images==='auto')?media.photos:[]
  const files=(media?.assets??[]).map(asset=>{
    const pages=visible.filter(s=>(s.candidate||s.source)===asset.id).map(s=>s.page).sort((a,b)=>a-b)
    const repeated=asset.id===media?.logo||asset.id===media?.font
    const manual=asset.role==='identity'&&!asset.mime.startsWith('image/')
    return {
      id:asset.id,
      purpose:asset.role==='identity'?(manual?'manual':'inspiration'):asset.role,
      localCheck:guides.some(g=>g.id===asset.id),
      textAI:{
        binary:false,
        manualText:manual&&!!media?.share.includes(asset.id),
        photoDescriptionOn:pages
      },
      pdf:repeated||!!pages.length,
      placement:repeated?'all':pages,
    }
  })
  return {
    schemaVersion:1,
    files,
    photoPolicy:art.images??'auto',
    activePhotos:visible.map(s=>({page:s.page,sourceId:s.source,renderedId:s.candidate||s.source,mode:s.mode})),
    manuals:guides.map(g=>({id:g.id,rules:guideRules(g.text!).map(({field,value})=>({
      field:typeof field==='number'?['paper','ink','accent'][field]:field,value
    }))})),
    decisions:conflicts.map(({key,source,label,current,expected,checkFont})=>({
      key,source,label,current,expected,
      result:media?.exceptions?.includes(key)?checkFont?'font-confirmed':'exception':'pending'
    })),
  }
}
export function brandConflicts(media:Media|undefined,art:Art):BrandConflict[] {
  if(!media)return []
  const result:BrandConflict[]=[]
  const colors=art.colors.map(c=>c.toUpperCase())
  for(const manual of activeGuides(media)){
    for(const rule of guideRules(manual.text!)){
      const record=(label:string,current:string,expected:string,change?:Partial<Art>,advice?:string,selection=current)=>{
        const key=[manual.id,rule.field,rule.value,selection].join(':')
        result.push({key,source:manual.name,label,current,expected,change,advice,checkFont:rule.field==='font'&&!!media.font})
      }
      if(typeof rule.field==='number'){
        const idx=rule.field
        if(colors[idx]!==rule.value)record(labels[idx],colors[idx],rule.value,{colors:colors.map((c,i)=>i===idx?rule.value:c)})
      }else if(rule.field==='tone'&&tone(colors[0])!==rule.value){
        const swap=tone(colors[1])===rule.value
        const next=[swap?colors[1]:rule.value==='light'?'#FFFFFF':'#111111',colors[0],colors[2]]
        record('Luminosidade do fundo',colors[0],next[0],{colors:next},'O tom atual de fundo passa para o texto.')
      }else if(rule.field==='background'&&art.background!=='fixed'){
        record('Ritmo das páginas','Fundos alternados','Fundo fixo',{background:'fixed'},
          'O fundo-base será o mesmo da capa ao fechamento.')
      }else if(rule.field==='font'&&(media.font||art.font!==rule.value)){
        const name=(font:Art['font'])=>font==='sans'?'Sem serifa':'Com serifa'
        const attached=media.assets.find(asset=>asset.id===media.font)
        record('Títulos',media.font?(attached?.name||'Fonte anexada'):name(art.font),name(rule.value),media.font?undefined:{font:rule.value},
          media.font?'A família da fonte anexada precisa de conferência manual. Confira os títulos na amostra ou desmarque a fonte em Revisar marca.':undefined,media.font||art.font)
      }else if(rule.field==='logo'&&!!media.logo!==(rule.value==='yes')){
        record('Assinatura',media.logo?'Com logo':'Em texto',media.logo?'Em texto':'Com logo',undefined,
          'Escolha o logotipo ou o nome em texto em Marca.',media.logo||'text')
      }else if(rule.field==='photos'&&media.photos.length&&(!art.images||art.images==='auto')){
        const ids=media.photos.map(s=>s.page+'-'+(s.candidate||s.source)).sort().join(',')
        record('Fotografia','Páginas '+media.photos.map(s=>s.page).join(', '),'Sem fotos',{images:'diagram'},
          'As fotos continuam na biblioteca local.',ids)
      }
    }
  }
  return result
}

export function assertBrand(media:Media|undefined,art:Art,exceptions?:unknown):string[]{
  const conflicts=brandConflicts(media,art)
  const allowed=new Set(Array.isArray(exceptions)?exceptions:[])
  if(conflicts.some(c=>!allowed.has(c.key)))throw Error('Há divergências com o manual de marca. Aplique as regras ou confirme as exceções antes de continuar.')
  // Unknown and stale authorizations must not carry forward.
  return conflicts.map(c=>c.key)
}
