// Ordem dos catálogos. Os códigos públicos são estáveis, inclusive em projetos antigos.
export const translated=['en','es','de','ja','fr','ru','it','nl','pl','tr','id','zh','fa','cs'] as const
export type Locale='pt'|typeof translated[number]
export const nativeNames:Record<Locale,string>={
  pt:'Português (Brasil)',en:'English',es:'Español',de:'Deutsch',ja:'日本語',fr:'Français',
  ru:'Русский',it:'Italiano',nl:'Nederlands',pl:'Polski',tr:'Türkçe',id:'Bahasa Indonesia',
  zh:'简体中文',fa:'فارسی',cs:'Čeština',
}
export const tag=(code:Locale)=>code==='pt'?'pt-BR':code==='zh'?'zh-CN':code
export function localeOf(value:unknown):Locale|undefined{
  if(typeof value!=='string'||value.length>50)return
  const key=value.trim().toLowerCase().replaceAll('_','-').split('-')[0]
  if(Object.hasOwn(nativeNames,key))return key as Locale
}
export function detectLocale(preferences:readonly string[]):Locale{
  for(const lang of preferences){
    const locale=localeOf(lang)
    if(locale)return locale
  }
  return 'en'
}
export function preference(value:unknown):Locale|'auto'{
  if(value==='auto'||typeof value==='string'&&Object.hasOwn(nativeNames,value))return value as Locale|'auto'
  throw Error('Escolha um idioma disponível.')
}
