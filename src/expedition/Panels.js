import {icon} from '../ui/icons.js';

export const tabNames={日志:'任务',行囊:'背包'};
export const compactPanel=()=>matchMedia('(max-width: 720px), (max-height: 480px)').matches;

export function element(tag,text,cls){
 const node=document.createElement(tag);
 if(text!==undefined&&text!==null)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
export function glyph(name){
 const node=element('span',null,'tc-symbol');
 node.innerHTML=icon(name);
 node.setAttribute('aria-hidden','true');
 return node;
}
export function title(name,right){
 const header=element('header',null,'tc-manager-title');
 header.append(element('h2',name));
 if(right)header.append(right);
 return header;
}
export function filters(book,entries,onSelect){
 const bar=element('div',null,'tc-manager-filters');
 for(const {id,label,count} of entries){
  const button=book.btn('',()=>onSelect(id));
  button.dataset.filter=id;
  button.append(element('span',label));
  if(count!==undefined)button.append(element('small',String(count)));
  bar.append(button);
 }
 return bar;
}
export function showFilter(bar,id){
 for(const button of bar.children)button.setAttribute('aria-pressed',String(button.dataset.filter===id));
}
export function searchBox(placeholder,value,onInput){
 const search=element('input',null,'tc-manager-search');
 search.type='search';search.placeholder=placeholder;search.value=value||'';
 search.autocomplete='off';search.setAttribute('aria-label',placeholder);
 search.oninput=()=>onInput(search.value);
 return search;
}
export function detailBack(book,onBack){
 const button=book.btn('',onBack);
 button.className='tc-detail-back';
 button.append(glyph('chevron-left'),document.createTextNode('返回列表'));
 return button;
}
export function matchesQuery(query,...values){
 const term=query.trim().toLocaleLowerCase();
 return !term||values.some(v=>v?.toLocaleLowerCase().includes(term));
}
