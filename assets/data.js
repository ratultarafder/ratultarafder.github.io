// Every number here is copied from the thesis tables named beside it.
export const SYS=[
  // id, name, kind, Table 4.2: mean track position error (km) [low, high] by day after genesis
  {id:'aurora',name:'Aurora 1.5',c:'--ai',err:[[197,163,235],[161,138,188],[175,153,198],[204,178,230],[216,180,264]],det:[.77,.71]},
  {id:'fengwu',name:'FengWu',c:'--ai',err:[[229,189,274],[188,157,229],[222,186,260],[239,204,280],[250,200,316]],det:[.70,.49]},
  {id:'pangu',name:'Pangu-Weather',c:'--ai',err:[[239,190,301],[208,173,252],[239,212,277],[253,213,297],[267,212,341]],det:[.78,.65]},
  {id:'ens',name:'ECMWF ensemble',c:'--ec',err:[[296,249,348],[250,217,293],[268,238,301],[283,242,329],[316,250,404]],det:[.67,.60]},
  {id:'control',name:'ECMWF control',c:'--ec',dash:1,err:[[344,289,411],[317,267,376],[343,297,387],[363,303,425],[414,331,503]],det:[.72,.65]},
  {id:'fcn',name:'FourCastNet 3',c:'--ai',dash:1,err:[[373,318,431],[351,308,395],[401,351,454],[496,422,570],[633,543,726]],det:[.47,.28]}
];
// Table 4.4: AI minus ECMWF counterpart, km, days 1 to 5 pooled, [mean, low, high]
export const PAIRS=[
  {a:'Aurora 1.5',b:'ensemble',L:[-78,-109,-45],D:[-105,-133,-80]},
  {a:'FengWu',b:'control',L:[-83,-127,-40],D:[-119,-175,-57]},
  {a:'Pangu-Weather',b:'control',L:[-57,-98,-13],D:[-91,-145,-38]},
  {a:'FourCastNet 3',b:'ensemble',L:[96,37,149],D:[156,96,221]}
];
