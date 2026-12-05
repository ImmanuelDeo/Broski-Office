// Roster + layout facts for the X City / Hero Tower build.
// Team ids stay stable: task routing, prompts and state validation key off them.
export const TEAMS = [
  {id:'reports',name:'DOS · Atelier',description:'Laporan · praktikum · kerja praktik · proposal',color:'#f0a3cf',center:[-12.5,-8.5],theme:'archive',agency:'DOS'},
  {id:'engineering',name:'MIGHTY GLORY · Studio',description:'Software · machine learning · sistem · QA',color:'#7fd8c8',center:[12.5,-8.5],theme:'lab',agency:'MG'},
  {id:'supervision',name:'H.A.C. · Commission',description:'Checkpoint · recovery · review seluruh tim',color:'#f0cd83',center:[-12.5,8.5],theme:'control',agency:'HAC'},
  {id:'intelligence',name:'FOMO · Observatory',description:'Jurnal · artikel · berita nasional dan internasional',color:'#ff9f6b',center:[12.5,8.5],theme:'social',agency:'FOMO'}
];
// Eight active agents, each wearing one Hero Tower tenant's costume.
export const AGENTS = [
  {id:'analyst',name:'Nice',team:'reports',role:'Research & report author',profile:'office-atlas',skin:'nice'},
  {id:'research-review',name:'Lucky Cyan',team:'reports',role:'Methodology & academic editor',profile:'office-lyra',skin:'cyan'},
  {id:'builder',name:'Dragon Boy',team:'engineering',role:'Software engineer',profile:'office-axel',skin:'dragon'},
  {id:'code-review',name:'E-Soul',team:'engineering',role:'QA & technical reviewer',profile:'office-echo',skin:'esoul'},
  {id:'editor-1',name:'Ghostblade',team:'engineering',role:'ML & data engineer',profile:'office-nova',skin:'ghost'},
  {id:'editor-2',name:'Little Johnny',team:'engineering',role:'Systems & integration engineer',profile:'office-pixel',skin:'johnny'},
  {id:'planner',name:'Queen',team:'supervision',role:'Cross-team supervisor',profile:'office-orion',skin:'queen'},
  {id:'ops-review',name:'Loli',team:'intelligence',role:'Daily research & scraping',profile:'office-mira',skin:'loli'}
];
// Canon palettes from the series; geometry.js turns each into a costume.
export const SKINS = {
  nice:{hair:'#f4f1e4',coat:'#f7f4ea',accent:'#d9b25f',style:'slick'},
  cyan:{hair:'#6fe4e0',coat:'#f4f7f5',accent:'#8ed6a4',style:'long'},
  dragon:{hair:'#8a5bd6',coat:'#e0663f',accent:'#f2d6a0',style:'mohawk'},
  esoul:{hair:'#1c2430',coat:'#2b4fa8',accent:'#79d7ff',style:'helmet'},
  ghost:{hair:'#e9e7e6',coat:'#171a20',accent:'#d9b25f',style:'mid'},
  johnny:{hair:'#f08a2e',coat:'#c85a2a',accent:'#f7efe3',style:'fox'},
  queen:{hair:'#f2ede4',coat:'#f4f2ea',accent:'#d9b25f',style:'braid'},
  loli:{hair:'#ff9ec9',coat:'#f2f3f5',accent:'#ff7fb5',style:'ponytail'}
};
