// Tücher-Kalkulator: Produktauswahl, Kalkulation und Kundenübersicht.
// Uses the base app's common catalog, validators and PDF renderer; loaded after app.js.
(() => {
'use strict';

const tkMlFormat='0.## "ml"', tkMlIntegerFormat='0 "ml"', tkExcelLitreFormat='0.0### "L"';
function tkExcelLitres(value) {
  return typeof value==='number' && Number.isFinite(value) ? {t:'n',v:value,z:tkExcelLitreFormat} : '–';
}
const volumePattern = /^(\d+(?:[.,]\d+)?)\s*(ml|l)$/i;
function tkVolSizes(p) { return (p?.sizes || []).filter(z => volumePattern.test(z)); }
function tkApplyFluidSize(s, size) {
  const match = volumePattern.exec(size);
  s.fluidSize = match ? size : ''; s.fPreis = tkPreisAusListe(PRODUCTS.find(x => x.id === s.fluidId), s.fluidSize);
  s.fInhalt = match ? match[1].replace('.', ',') : '';
  s.fInhaltUnit = match ? match[2].toLowerCase() : 'l';
}
function tkPreisAusListe(p, size) {
  if (!p || !size) return '';
  const n=tkNum(state.priceByArt?.[resolveArtNr(p,size)]?.UVP);
  return Number.isFinite(n) && n>0 ? n.toFixed(2).replace('.',',') : '';
}
function tkCents(n) { return (n * 100).toLocaleString('de-DE', {maximumFractionDigits:2}) + ' ct'; }
function tkOptisal(d) { return d.fluidId === 'optisal-plus' && d.fluidTyp === 'konzentrat'; }
const tkPif=(id,page)=>'https://assets.schumacher-online.com/v1/public/products/'+id+'/assets/pif/de-DE#page='+page;
const tkUseNote='Kurze Einwirkzeiten helfen auf häufig genutzten patientennahen Flächen. Längere Zeiten passen eher zu planbaren Einsätzen.';
const tkCostNote='Stückpreis nur bei gleichem Einsatz, passender Fläche, gleichem Wirkspektrum und bekanntem Tuchverbrauch vergleichen. Ohne Personal.';
const tkUnknownUse={use:'Eignung für den Einsatz prüfen.',spectrum:'Nicht hinterlegt',time:'Herstellerangaben prüfen.'};
function tkRtuUse(id) {
  if (['descosept-sensitive-wipes','descosept-sensitive-wipes-xl'].includes(id)) return {
    use:'Patientennahe, alkoholbeständige Flächen.',
    spectrum:'Begrenzt viruzid PLUS (EN 14476)',time:'2 Min. bei niedriger, 3 Min. bei hoher Belastung.',
    source:tkPif(id.endsWith('-xl')?100048:100047,4)
  };
  if (['cleanisept-wipes','cleanisept-wipes-maxi'].includes(id)) return {
    use:'Alkoholempfindliche Flächen und Inventar.',
    spectrum:'Begrenzt viruzid (EN 14476)',time:'1 Min. bei niedriger und hoher Belastung.',
    source:tkPif(id.endsWith('-maxi')?100042:100039,3)
  };
  if (['cleanisept-wipes-forte','cleanisept-wipes-forte-maxi'].includes(id)) return {
    use:'Geeignete Medizinprodukte.',
    spectrum:'Viruzid (EN 14476)',time:'1 Min. im Test bei hoher Belastung. Aufbereitungszeiten separat prüfen.',
    source:tkPif(id.endsWith('-maxi')?100041:100040,4)
  };
  return tkUnknownUse;
}
function tkConcentration(x) {
  if (x.fluidTyp!=='konzentrat' || x.konzWeg!=='prozent') return null;
  const n=tkNum(x.prozent);
  return Number.isFinite(n) && n>0 && n<=100 && (!tkOptisal(x) || tkOptisalRate(n)!==undefined) ? n : null;
}
const tkLimEN='Begrenzt viruzid (EN 14476)';
const tkPlusEN='Begrenzt viruzid PLUS (EN 14476)';
const tkViruEN='Viruzid (EN 14476)';
const tkBV='Bakterizid/levurozid (VAH/EN 16615)';
const tkOptisalRates=[
  {pct:.5, minutes:60, spectrum:tkLimEN, condition:'niedrige und hohe Belastung',
    extra:'Auch bakterizid/levurozid bei 60 Min. (VAH/EN 16615, hohe Belastung, mit Mechanik).'},
  {pct:1, minutes:60, spectrum:tkPlusEN, condition:'niedrige und hohe Belastung',
    extra:'Begrenzt viruzid: 5 Min. (EN 14476, niedrige und hohe Belastung). Bakterizid/levurozid: 30 Min. (VAH/EN 16615, hohe Belastung, mit Mechanik).'},
  {pct:1.5, minutes:15, spectrum:tkBV, condition:'hohe Belastung, mit Mechanik',
    extra:'Auch tuberkulozid: 60 Min. (M. terrae, EN 14348, hohe Belastung).'},
  {pct:2, minutes:30, spectrum:tkPlusEN, condition:'niedrige und hohe Belastung'},
  {pct:2.5, minutes:5, spectrum:tkBV, condition:'hohe Belastung, mit Mechanik'},
  {pct:3, minutes:60, spectrum:'Fungizid (A. brasiliensis, DGHM)', condition:'hohe Belastung; ergänzendes Prüfergebnis'}
];
function tkOptisalRate(pct) { return tkOptisalRates.find(r=>r.pct===pct); }
function tkOptisalRateText(r) { return r.minutes+' Min. bei '+tkNumFmt(r.pct)+' % ('+r.condition+')'; }
function tkOptisalDoseHtml() {
  const values=tkOptisalRates.map(r=>[String(r.pct).replace('.',','),tkNumFmt(r.pct)+' %']);
  return '<p class="tk-label">Konzentration für die Kostenrechnung</p>'+tkSeg('d.prozent',values)+
    '<p class="tk-hint">Das Wirkspektrum hängt von der gewählten Konzentration ab.</p>';
}
// Exact documented concentrations; never infer a higher claim or interpolate.
const tkLiquidTimes={
  'optisal-plus': {
    source:tkPif(100027,3), use:'Geeignete Flächen, auch patientennah.',
    rows:Object.fromEntries(tkOptisalRates.map(r=>[r.pct,[r.spectrum,tkOptisalRateText(r)]]))
  },
  'optisal-n': {
    source:tkPif(100026,4), use:'Geeignete Oberflächen.',
    rows:{0.5:[tkLimEN,'60 Min. bei 0,5 % (niedrige und hohe Belastung)'],1:[tkLimEN,'15 Min. bei 1 % (niedrige und hohe Belastung)']}
  },
  'cleanisept': {
    source:tkPif(100025,3),
    rows:{1:['Bakterizid/levurozid (EN 13727, EN 13624, EN 16615)','30 Min. bei 1 % (hohe Belastung, mit Mechanik)'],
      1.25:[tkLimEN,'30 Min. bei 1,25 % (niedrige und hohe Belastung)'],2:[tkLimEN,'15 Min. bei 2 % (niedrige und hohe Belastung)'],
      7.5:[tkLimEN,'1 Min. bei 7,5 % (niedrige und hohe Belastung)']}
  },
  'eco-incidin-pro': {
    source:'https://en-de.ecolab.com/-/media/Widen/Healthcare/INCIDIN-PRO_MD-BIO-PT2_DE_LR_pdf.pdf#page=2',
    rows:{0.5:[tkLimEN,'30 Min. bei 0,5 % (hohe Belastung)'],1:[tkPlusEN,'60 Min. bei 1 % (hohe Belastung)'],
      1.5:[tkLimEN,'5 Min. bei 1,5 % (hohe Belastung)'],2:[tkPlusEN,'30 Min. bei 2 % (hohe Belastung)']}
  },
  'sch-terralin-protect': {
    source:'https://www.schuelke.com/wMedia-25/docs/produkte/produkt/de-DE/P-910692/ReleasedProduct-910692-DE-de-01-51-ProdInfoSheet-de_DE.pdf#page=1',
    rows:{0.5:[tkLimEN,'15 Min. bei 0,5 % (hohe Belastung)'],1:[tkPlusEN,'240 Min. bei 1 % (geringe Belastung)'],
      2:['Norovirus (MNV; EN 14476)','120 Min. bei 2 % (geringe Belastung)']}
  },
  'bode-mikrobac-forte': {
    source:'https://cdn.hartmann.info/product/151522.pdf#page=1',
    rows:{0.5:[tkPlusEN,'240 Min. bei 0,5 % (geringe und hohe Belastung)'],1:[tkLimEN,'5 Min. bei 1 % (hohe Belastung)'],
      1.5:['Bakterizid/levurozid (VAH/EN)','5 Min. bei 1,5 % (geringe und hohe Belastung)'],
      2:[tkPlusEN,'120 Min. bei 2 % (geringe und hohe Belastung)']}
  },
  'bode-kohrsolin-ff': {
    source:'https://www.hartmann.info/-/media/country/website/archive/disinfection/doc/sortimentskatalog-desinfektion-hygiene-2023.pdf?rev=65aebfc7f37b435db14ac5c4cfbd60b0&sc_lang=de-de#page=42',
    rows:{0.5:[tkPlusEN,'30 Min. bei 0,5 % (geringe Belastung)'],1:[tkPlusEN,'15 Min. bei geringer, 30 Min. bei hoher Belastung (1 %)'],
      1.5:[tkViruEN,'30 Min. bei 1,5 % (geringe Belastung)'],2:['Viruzid (DVV/RKI)','120 Min. bei 2 % (DVV/RKI)']}
  },
  'bb-hexaquart-xl': {
    // Original B. Braun leaflet; the vendor hosts a copy because the previous manufacturer PDF URL no longer resolves.
    source:'https://www.ksmedizintechnik.de/wp-content/pdf_datenblaetter/bbraun/BBraun_Hexaquart_XL.pdf#page=1',
    rows:{0.5:[tkLimEN,'60 Min. bei 0,5 %'],1:[tkLimEN,'5 Min. bei 1 %'],1.5:['Adenoviren (EN 14476)','30 Min. bei 1,5 %'],
      2:[tkPlusEN,'60 Min. bei 2 %']}
  },
  'bb-hexaquart-pure': {
    source:'https://www.bbraun.de/content/dam/catalog/bbraun/bbraunProductCatalog/S/AEM2015/de-de/b308/hexaquart-pure.pdf#page=1',
    rows:{0.5:[tkLimEN,'30 Min. bei 0,5 %'],1:[tkLimEN,'5 Min. bei 1 %'],
      2:['Polyomaviren (EN 14476)','5 Min. bei geringer, 15 Min. bei hoher Belastung (2 %)']}
  },
  'bb-melsept-sf': {
    source:'https://www.ksmedizintechnik.de/wp-content/pdf_datenblaetter/bbraun/BBraun_MelseptSF.pdf#page=1',
    rows:{0.5:['Begrenzt viruzid','15 Min. bei 0,5 %'],1:['Noroviren (Surrogat MNV)','30 Min. bei 1 %'],2:['Viruzid','120 Min. bei 2 %']}
  }
};
function tkLiquidUse(x) {
  const product=x.fluidProductId || x.fluidId;
  const data=tkLiquidTimes[product];
  if (!data || x.fluidTyp!=='konzentrat') {
    return x.fluidTyp==='kosten' ? {...tkUnknownUse,time:'Kosten direkt erfasst. Einwirkzeit laut Produktinformation gesondert prüfen.'} : tkUnknownUse;
  }
  const conc=tkConcentration(x), hit=conc===null ? null : data.rows[conc];
  const use=data.use || 'Geeignete Oberflächen.';
  const op=x.fluidProductId && hit ? ' · Gebrauchslösung' : '';
  return {use,
    spectrum:hit ? hit[0] : 'Für den gewählten Rechenwert nicht hinterlegt',
    time:hit ? hit[1]+op : 'Für diese Eingabe keine Einwirkzeit ableitbar. Herstellerangaben prüfen.',
    source:data.source, extra:tkOptisal(x)?tkOptisalRate(conc)?.extra:''
  };
}
function tkUseForSide(side) {
  const t=state.tk, x=t[side];
  if(side==='d')return tkLiquidUse(tkDryInput(x));
  if(side==='c')return x.typ==='trocken'?tkLiquidUse(tkCompEffective(x)):tkUnknownUse;
  return tkRtuUse(x.produktId);
}
function tkUseDetails(x) {
  return '<strong>'+escapeHtml(x.spectrum)+'</strong><br>'+escapeHtml(x.time)+
    (x.extra?'<br>'+escapeHtml(x.extra):'')+
    (x.source?' <a href="'+escapeHtml(x.source)+'" target="_blank" rel="noopener noreferrer">Produktinformation</a>':'');
}
function tkUseHtml(side, part) {
  const x = tkUseForSide(side);
  return part === 'einsatz'
    ? '<p class="tk-hint"><strong>Einsatz:</strong> '+escapeHtml(x.use)+'</p>'
    : '<div class="tk-hint" id="tkUse-'+side+'">'+tkUseDetails(x)+'</div>';
}
const tkBrand = { blue:[16,36,67], green:[68,173,69], pale:[237,246,238], muted:[79,99,117], line:[218,228,235] };
// Tuchmaße (nicht Reichweite): Dr. Schumacher PIF 100039/47/48/49/52/75/77
// und Gesamtkatalog (Artikelnummern 00-235-D100, 00-235-T100, 00-323-RS120, 00-401-T100-01).
const tkOwnWipeDimensions = {
  'descosept-sensitive-wipes':{60:'20 × 22 cm',100:'20 × 20 cm'},
  'descosept-sensitive-wipes-xl':'17,5 × 36 cm',
  'descosept-pur-wipes-rtu':'17,5 × 36 cm',
  'descosept-spezial-wipes':'30 × 32 cm',
  'descoderm-pads':'8 × 6 cm',
  'cleanisept-wipes':'14 × 20 cm',
  'cleanisept-wipes-maxi':'20 × 22 cm',
  'cleanisept-wipes-forte':'14 × 20 cm',
  'cleanisept-wipes-forte-maxi':'20 × 22 cm',
  'ultrasol-oxy-wipes':'20 × 20 cm',
  'ultrasol-oxy-wipes-xl':'17,5 × 36 cm',
  'one-system-plus':'30 × 32 cm',
  'one-system-basic':'17,5 × 36 cm'
};
// HARTMANN 82160 S. 2; schülke wipes Produktseite; Ecolab FlexPack Produktblatt S. 2.
// B. Braun Meliseptol Wipes sensitive: nur die ausdrücklich belegte Nachfüllpackung (19530).
const tkMarketWipeDimensions = {
  'bode-x-wipes-40':'20 × 30 cm',
  'bode-x-wipes-basic-90':'20 × 30 cm',
  'schuelke-wipes-111':'30 × 24 cm',
  'ecolab-incidin-flexpack':'20 × 38 cm',
  'bb-meliseptol-wipes-sensitive':{60:'15,2 × 20 cm'}
};
function tkCatalogueDimensions(x) {
  const ownViaManufacturer=x.typ==='trocken' && x.companyId===tkSchumacherRollCompany.id;
  const market=!!(x.productId && !x.ownSetId && !x.produktId && !x.setId && !ownViaManufacturer);
  const items=market?tkMarketWipeDimensions:tkOwnWipeDimensions;
  const item=items[x.produktId||x.setId||x.ownSetId||x.productId];
  const variant=market?x.pack:tkSizeTuecher(x.size||x.setSize||x.ownSetSize||(ownViaManufacturer?x.pack:''));
  return typeof item==='string'?item:item?.[variant]||'';
}
function tkWipeDimensions(x) {
  const fromCatalogue=tkCatalogueDimensions(x);
  if(fromCatalogue)return fromCatalogue;
  const m=/^\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*[x×]\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:cm)?\s*$/i.exec(x.wipeDimensions||'');
  if(!m)return '';
  const measures=m.slice(1).map(n=>Number(n.replace(',','.')));
  return measures.every(n=>n>0)?measures.map(n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})).join(' × ')+' cm':'';
}
function tkWipeDimensionsField(side) {
  const known=tkCatalogueDimensions(state.tk[side]);
  return known ? '<p class="tk-hint">Tuchmaße: '+escapeHtml(known)+'</p>'
    : tkField(side+'.wipeDimensions','Tuchmaße (cm, optional)','z. B. 20 × 30', {text:true});
}
// Hersteller-Produktblätter DE: Ecolab Incidin Pro DE-0126, schülke terralin protect,
// HARTMANN Mikrobac forte/Kohrsolin FF und B. Braun Hexaquart XL/pure/Melsept SF.
// Die dritte Spalte ist das Gesamtvolumen der bepreisten Einheit.
const tkCompetitorVolumes = {
  'eco-incidin-pro':[['karton-3x2','Karton 3 × 2 L',6],['kanister-6','Kanister 6 L',6],['kanister-20','Kanister 20 L',20]],
  'sch-terralin-protect':[['flasche-2','Flasche 2 L',2],['kanister-5','Kanister 5 L',5]],
  'bode-mikrobac-forte':[['karton-250x20','Karton 250 × 20 ml',5],['kanister-5','Kanister 5 L',5],['fass-200','Fass 200 L',200]],
  'bode-kohrsolin-ff':[['karton-125x40','Karton 125 × 40 ml',5],['kanister-5','Kanister 5 L',5]],
  'bb-hexaquart-xl':[['flasche-1','Flasche 1 L',1],['kanister-5','Kanister 5 L',5]],
  'bb-hexaquart-pure':[['flasche-1','Flasche 1 L',1],['kanister-5','Kanister 5 L',5]],
  'bb-melsept-sf':[['flasche-1','Flasche 1 L',1],['kanister-5','Kanister 5 L',5]]
};
function tkProductVolumes(d) {
  if(d.fluidProductId) return tkCompetitorVolumes[d.fluidProductId] || [];
  const p=PRODUCTS.find(x=>x.id===d.fluidId);
  return tkVolSizes(p).map(size=>{
    const v=volumePattern.exec(size);
    return [size,size,Number(v[1].replace(',','.'))*(v[2].toLowerCase()==='l'?1:.001)];
  });
}
function tkVolumeInput(c, candidate) {
  const match=(tkCompetitorVolumes[c.fluidProductId] || []).find(v=>v[0]===candidate);
  c.volume=match?.[0] || ''; c.fInhalt=match ? String(match[2]) : ''; c.fInhaltUnit='l';
}
const tkQuickPct=[.5,1,1.5,2];
function tkPercentQuick(side) {
  const x=state.tk[side], n=tkNum(x.prozent);
  const known=tkLiquidTimes[x.fluidProductId||x.fluidId]?.rows || {};
  const rates=[...new Set([...tkQuickPct,...Object.keys(known).map(Number)])].sort((a,b)=>a-b);
  const individual=x.prozentIndividuell || n!==null && !rates.includes(n);
  const options=rates.map(p=>[String(p).replace('.',','),tkNumFmt(p)+' %']);
  options.push(['individuell','Individuell']);
  const active=individual ? 'individuell' : options.find(([value])=>tkNum(value)===n)?.[0];
  return `<p class="tk-label">Konzentration für die Kostenrechnung (Vol.-%)</p>
    <div class="acq-seg tk-seg">${options.map(([value,label])=>`<button type="button" class="filter-chip ${active===value?'active':''}" aria-pressed="${active===value}" data-tk-set="${side}.prozentwahl" data-val="${value}">${label}</button>`).join('')}</div>
    ${individual ? tkField(side+'.prozent','Individuelle Konzentration (Vol.-%)','') : ''}`;
}
function tkFillLitres(x) {
  const n=tkNum(String(x.fuell??'').replace(/\s*l$/i,''));
  return n!==null && Number.isFinite(n) ? n*(x.fuellUnit==='ml'?.001:1) : null;
}
function tkLitres(n) {
  return n.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:10})+' L';
}
function tkFillField(side) {
  return tkField(side+'.fuell','Fertige Lösung je Befüllung (L)','z. B. 3,0 L');
}


function tkEditableColumns() {
  const t=state.tk, out=[];
  const keep=x=>!x.vertraulich || x.freigabe;
  const rtu=(x,model,missing=[])=>{
    if(!keep(x)) return;
    out.push({name:tkSkuName(x,'Gebrauchsfertige Tücher'), type:'Vorgetränkt', dimensions:tkWipeDimensions(x), count:model.stueck, price:model.preis,
      discard:model.verworfen, total:model.preis, unit:model.proTuch, usable:model.proNutzbar, missing});
  };
  rtu(t.w,tkCalcW());
  tkRtuSlots.forEach(k=>{const x=t[k]; if(x.on&&x.produktId)rtu(x,tkCalcCompetition(x));});
  const dry=(input,model,name,missing=[])=>{
    const x=tkDryInput(input), v=tkValidators(x,{});
    const vol=(f,u)=>{const n=v.pos(f);return n===null?null:n*(x[u]==='l'?1000:1);};
    let type = x.fluidTyp==='kosten' ? 'Kosten je Befüllung' : x.fluidTyp==='rtu' ? 'Vormischung'
      : x.konzWeg==='ml' ? 'Konzentrat in ml' : 'Konzentrat in %';
    if (!x.fluidTyp) type='Konzentrat in ml';
    const packageMl=vol('fInhalt','fInhaltUnit');
    const volumes=tkProductVolumes(x), volumeLabel=volumes.find(v=>v[0]===(x.volume||x.fluidSize))?.[1] || '';
    out.push({name, type, dimensions:tkWipeDimensions(x), count:model.stueck, price:model.preis, dispenser:model.spender,
      liquidPrice:v.money('fPreis'), volumeL:packageMl===null?null:packageMl/1000, volumes, volumeLabel, fill:tkFillLitres(x),
      pct:type==='Konzentrat in %'?v.pos('prozent'):null, mlIn:v.pos('konzMl'), direct:v.money('fDirekt',true), discard:model.verworfen,
      ml:model.mlKonz, liquid:model.fluid,total:model.befuellung,unit:model.proTuch,usable:model.proNutzbar,missing,optisal:tkOptisal(x)});
  };
  if (t.vergleich && keep(t.d)) dry(t.d,tkCalcD(),[t.d.titel || 'Selbst getränkte Tücher',t.d.fluidName].filter(Boolean).join(' · '));
  const plan=tkCompExcelPlan(t);
  if (!t.c.exportAus && plan) {
    const m=tkCalcCompetition();
    if (t.c.typ==='trocken') dry(tkCompEffective(t.c),m,[...new Set([t.c.hersteller,t.c.titel,t.c.fluidName].filter(Boolean))].join(' · '),plan.missing);
    else rtu({...t.c,titel:[t.c.hersteller,t.c.titel].filter(Boolean).join(' · ')},m,plan.missing);
  }
  return out;
}
function tkEditableUsesPreset(c) {
  return Boolean(c.volumes?.length && (c.volumeLabel || !Number.isFinite(c.volumeL) || c.volumeL<=0));
}
function tkMakeEditableSheet(XLSX, cols) {
  const cell=(expr,v,z)=>({t:typeof v==='number'?'n':'s',f:expr,v:v??'',z});
  const ct=n=>n===null||n===undefined?null:n*100;
  const row=(label,f)=>[label,...cols.map((c,i)=>f(c,XLSX.utils.encode_col(i+1)))];
  const val=(c,k)=>c[k]??'';
  const euroFormat='#,##0.00## "€"', cent='0.00 "ct"';
  const euroIn=(c,k)=>({t:typeof c[k]==='number'?'n':'s',v:c[k]??'',z:euroFormat});
  const r=[
    ['Werte ändern · Materialkosten pro Tuch'],
    [cols.some(c=>c.missing?.length) ? 'Rote Preisfelder ausfüllen. Die Ergebnisse rechnen automatisch neu. Hellblaue Eingaben sind änderbar.' : 'Hellblaue Felder ändern. Die Ergebnisse darunter werden per Formel neu berechnet.'],
    row('Produkt',c=>c.name),
    row('Rechenart',c=>c.type),
    row('Tücher je Packung / Rolle / Set',c=>val(c,'count')),
    row('Nettopreis Packung / Rolle / Set (€)',c=>euroIn(c,'price')),
    row('Zusätzlicher Einwegspender (€)',c=>euroIn(c,'dispenser')),
    row('Nettopreis Flüssigkeitsgebinde (€)',c=>euroIn(c,'liquidPrice')),
    row('Inhalt Flüssigkeitsgebinde (Liter)',(c,k)=>{
      if(!tkEditableUsesPreset(c)) return {t:typeof c.volumeL==='number'?'n':'s',v:c.volumeL??'',z:tkExcelLitreFormat};
      const f=c.volumes.reduceRight((rest,[,label,litres])=>'IF('+k+'21="'+label.replace(/"/g,'""')+'",'+litres+','+rest+')','""');
      return cell(f,c.volumeL,tkExcelLitreFormat);
    }),
    row('Fertige Lösung je Befüllung (L)',c=>({t:typeof c.fill==='number'?'n':'s',v:c.fill??'',z:'0.0### "L"'})),
    row('Konzentration in Vol.-% (1 entspricht 1 Vol.-%)',c=>val(c,'pct')),
    row('Konzentrat je Befüllung direkt (ml)',c=>({t:typeof c.mlIn==='number'?'n':'s',v:c.mlIn??'',z:tkMlFormat})),
    row('Flüssigkeitskosten je Befüllung direkt (€)',c=>euroIn(c,'direct')),
    row('Verworfene Tücher je Gebinde',c=>val(c,'discard')),
    [],
    row('Berechnete Flüssigkeitsmenge je Befüllung (ml)',(c,k)=>{
      const a=i=>k+i;
      const allowed=c.optisal?',OR('+tkOptisalRates.map(r=>a(11)+'='+r.pct).join(',')+')':'';
      const f='IFERROR(IF('+a(4)+'="Konzentrat in %",IF(AND(ISNUMBER('+a(10)+'),'+a(10)+'>0,ISNUMBER('+a(11)+'),'+a(11)+'>0,'+a(11)+'<=100'+allowed+'),'+a(10)+'*1000*'+a(11)+'/100,""),IF('+a(4)+'="Konzentrat in ml",IF(AND(ISNUMBER('+a(12)+'),'+a(12)+'>0),'+a(12)+',""),IF('+a(4)+'="Vormischung",IF(AND(ISNUMBER('+a(10)+'),'+a(10)+'>0),'+a(10)+'*1000,""),""))),"")';
      return cell(f,c.ml,tkMlFormat);
    }),
    row('Berechnete Flüssigkeitskosten (€)',(c,k)=>cell('IFERROR(IF('+k+'4="Vorgetränkt",0,IF('+k+'4="Kosten je Befüllung",IF(AND(ISNUMBER('+k+'13),'+k+'13>=0),'+k+'13,""),IF(AND(ISNUMBER('+k+'16),ISNUMBER('+k+'8),'+k+'8>0,ISNUMBER('+k+'9),'+k+'9>0),'+k+'16*'+k+'8/('+k+'9*1000),""))),"")',c.type==='Vorgetränkt'?0:c.liquid,euroFormat)),
    row('Nettomaterialkosten gesamt (€)',(c,k)=>cell('IFERROR(IF(AND(ISNUMBER('+k+'6),'+k+'6>0,ISNUMBER('+k+'17),OR('+k+'4="Vorgetränkt",AND(ISNUMBER('+k+'7),'+k+'7>=0))),'+k+'6+IF('+k+'4="Vorgetränkt",0,'+k+'7)+'+k+'17,""),"")',c.total,euroFormat)),
    row('Netto pro Tuch (ct)',(c,k)=>cell('IFERROR(IF(AND(ISNUMBER('+k+'18),ISNUMBER('+k+'5),'+k+'5>0,MOD('+k+'5,1)=0),'+k+'18/'+k+'5*100,""),"")',ct(c.unit),cent)),
    row('Netto pro nutzbarem Tuch (ct)',(c,k)=>cell('IFERROR(IF(AND(ISNUMBER('+k+'19),ISNUMBER('+k+'14),'+k+'14>=0,'+k+'14<'+k+'5,MOD('+k+'14,1)=0),'+k+'18/('+k+'5-'+k+'14)*100,""),"")',ct(c.usable),cent)),
    row('Gebinde aus Herstellerliste wählen',c=>c.volumeLabel || ''),
    [],
    ['Gebinde in Zeile 21 wählen oder den individuellen Inhalt in Zeile 9 (Liter) ändern.'],
    ['Bei neuer Gebindegröße bitte auch den Nettopreis des gewählten Gebindes anpassen.'],
    ['Nur Materialkosten, ohne Personalaufwand. Für Konzentration und Einsatz gelten Herstellerangaben und Hygieneplan.'],
    [],
    row('Tuchmaße',c=>c.dimensions || '–')
  ];
  const sh=XLSX.utils.aoa_to_sheet(r);
  sh['!cols']=[{wch:58},...cols.map(()=>({wch:35}))];
  sh['!rows']=r.map((_,i)=>({hpt:i===0?25:i===2?46:20}));
  return sh;
}
function tkFormatPriceInput(value) {
  const x=tkNum(value);
  return x===null || !Number.isFinite(x) || x<0 ? value
    : x.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:20})+' €';
}
const tkMoneyInputKeys = new Set(['preis','spenderPreis','fPreis','fDirekt']);
function tkIsPriceCell(value) {
  return typeof value === 'string' && /^\d+(?:\.\d{3})*(?:,\d+)?\s*(?:€|ct)(?:\s+je Befüllung)?$/.test(value);
}
function tkIsUnitPrice(label,value) { return label==='Netto pro Tuch' && tkIsPriceCell(value); }
function tkPreviewHtml(m) {
  const logo = '<img src="public/assets/dr-schumacher-logo.png" alt="Dr. Schumacher" width="138">';
  const who = state.tk.absender.trim();
  return `<div class="tk-paper tk-branded-export">
    <div class="tk-export-head"><div><h2>${escapeHtml(m.title)}</h2><p class="tk-paper-sub">${who ? 'Erstellt von '+escapeHtml(who)+' · ' : ''}Dr. Schumacher GmbH</p>${m.institution ? '<p class="tk-paper-sub">Klinik / Einrichtung: '+escapeHtml(m.institution)+'</p>' : ''}</div><div class="tk-export-brand">${logo}<p class="tk-paper-sub">${escapeHtml(m.date)}</p></div></div>
    ${m.sections.map(sec => {
      const cls = sec.cols ? ' tk-export-compare' : '';
      const cols = sec.cols ? '<colgroup><col style="width:24%">'+sec.cols.slice(1).map(()=>'<col style="width:'+(76/(sec.cols.length-1))+'%">').join('')+'</colgroup>' : '<colgroup><col style="width:38%"><col style="width:62%"></colgroup>';
      return `<h3>${escapeHtml(sec.title)}</h3>
        ${sec.rows ? `<div class="tk-export-scroll" ${sec.cols ? 'tabindex="0" role="region" aria-label="Vergleichstabelle"' : ''}>
          <table class="tk-export-table${cls}">${cols}
            ${sec.cols ? `<thead><tr>${sec.cols.map(c=>'<th scope="col" style="white-space:pre-line">'+escapeHtml(c)+'</th>').join('')}</tr></thead>` : ''}
            <tbody>${sec.rows.map(([label,...values])=>`<tr><th scope="row">${escapeHtml(label)}</th>${values.map(v=>`<td class="${tkIsUnitPrice(label,v) ? 'tk-export-price' : tkIsPriceCell(v) ? 'tk-export-amount' : ''}">${escapeHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>` : ''}
        ${sec.list ? `<ul>${sec.list.map(x=>'<li>'+escapeHtml(x)+'</li>').join('')}</ul>` : ''}`;
    }).join('')}
  </div>`;
}
async function tkDownloadPdf() {
  if (!window.jspdf) { alert('PDF-Funktion nicht verfügbar. Bitte lade die App online neu.'); return; }
  const m = tkReportModel();
  const doc = new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'landscape'});
  const pw=doc.internal.pageSize.getWidth(), ph=doc.internal.pageSize.getHeight(), mx=13, width=pw-2*mx;
  const {blue,pale,muted,line}=tkBrand;
  const logo=await logoDataUrl();
  let y=15;
  doc.setFont('helvetica','normal'); doc.setFontSize(19); doc.setTextColor(...blue);
  const title=doc.splitTextToSize(m.title,width-(logo ? 48 : 0));
  doc.text(title,mx,y); if (logo) doc.addImage(logo,'PNG',pw-mx-37,9,37,13.3);
  y+=6+(title.length-1)*6;
  doc.setFontSize(9); doc.setTextColor(...muted);
  const who=state.tk.absender.trim();
  const sender=doc.splitTextToSize((who ? 'Erstellt von '+who+' · ' : '') + 'Dr. Schumacher GmbH',width-48);
  doc.text(sender,mx,y);
  y+=4*(sender.length-1);
  const dateY=27;
  doc.text(m.date,pw-mx-(logo ? 18.5 : 0),dateY,{align:logo?'center':'right'});
  if(m.institution) {
    y+=5;
    const details=doc.splitTextToSize('Klinik / Einrichtung: '+m.institution,width-48);
    doc.text(details,mx,y);
    y+=4*(details.length-1);
  }
  y=Math.max(y+6,dateY+6);
  for (const sec of m.sections) {
    if (y>ph-(sec.list ? 22 : 25)) { doc.addPage(); y=15; }
    doc.setFont('helvetica','normal'); doc.setFontSize(10.5); doc.setTextColor(...blue);
    doc.text(sec.title,mx,y); y+=2;
    const cols={};
    if (sec.cols) {
      cols[0]={cellWidth:width*.20};
      for (let j=1;j<sec.cols.length;j++) cols[j]={cellWidth:width*.80/(sec.cols.length-1)};
    } else if (sec.rows) { cols[0]={cellWidth:width*.38}; cols[1]={cellWidth:width*.62}; }
    else { cols[0]={cellWidth:8}; cols[1]={cellWidth:width-8}; }
    const body=sec.rows || sec.list.map(x=>['•',x]);
    const opts={startY:y, margin:{left:mx,right:mx,top:15,bottom:9}, theme:'grid', tableWidth:width,
      body, columnStyles:cols, styles:{font:'helvetica',fontStyle:'normal',fontSize:sec.list?8.5:9,textColor:blue,lineColor:line,lineWidth:.12,cellPadding:{top:.48,bottom:.48,left:1.9,right:1.9},overflow:'linebreak',valign:'top'},
      rowPageBreak:'avoid',
      didParseCell: e=>{
        if(e.section==='body') {
          if(e.row.index%2===0 && sec.rows) e.cell.styles.fillColor=[247,250,252];
          if(e.column.index===0 && sec.rows) e.cell.styles.textColor=muted;
          if(e.column.index>0 && tkIsPriceCell(e.cell.raw)) {
            e.cell.styles.halign='right';
            if(tkIsUnitPrice(e.row.raw[0], e.cell.raw)) {
              e.cell.styles.fontStyle='bold'; e.cell.styles.fillColor=pale;
            }
          }
        }
      }};
    if(sec.cols) {
      opts.head=[sec.cols];
      opts.headStyles={fillColor:blue,textColor:255,fontStyle:'normal',lineColor:line,lineWidth:.12};
    }
    doc.autoTable(opts);
    y=doc.lastAutoTable.finalY+3.8;
  }
  const pages=doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){
    doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...muted);
    doc.text('Seite '+i+' von '+pages,pw-mx,ph-5,{align:'right'});
  }
  doc.save(tkFilename());
}
function tkSetFill(d) {
  // Dr. Schumacher: ONE SYSTEM BASIC PIF 100075 and ONE SYSTEM PLUS PIF 100077.
  if (d.setId === 'one-system-basic') return d.fluidId === 'ultrasol-oxy' ? '2' : '2,5';
  if (d.setId === 'one-system-plus') return '3';
  return '';
}
function tkFixedFill(d) { return Boolean(tkSetFill(d)) && tkOptisal(d); }
function tkDryInput(s) {
  const x={...s}, fill=tkSetFill(s);
  if(fill) {
    if(!x.spenderInkl) x.spenderInkl='ja';
    if(!x.stueck) x.stueck=tkSizeTuecher(x.setSize) || (x.setId==='one-system-basic' ? '120' : '100');
    if(!x.fuell || tkFixedFill(x)) { x.fuell=fill; x.fuellUnit='l'; }
  }
  if(tkFixedFill(x)) { if(x.konzWeg==='ml') x.prozent=''; x.konzWeg='prozent'; }
  return x;
}
function tkExcelScenario() {
  const t = state.tk, d = t.d;
  if (!t.vergleich || !tkFixedFill(d) || d.vertraulich && !d.freigabe) return null;
  const model = tkCalcD();
  const v = tkValidators(d, {});
  const p = v.money('fPreis'), n = v.pos('fInhalt');
  if (model.preis === null || model.spender === null || model.stueck === null || p === null || n === null) return null;
  const pr = tkNum(tkDryInput(d).prozent);
  return { title:(d.setId === 'one-system-basic' ? 'ONE SYSTEM BASIC' : 'ONE SYSTEM PLUS')+' mit OPTISAL PLUS', fill:tkNum(tkSetFill(d))*1000,
    set:model.preis + model.spender, count:model.stueck, price:p, volume:n * (d.fInhaltUnit === 'l' ? 1000 : 1),
    selected:tkOptisalRate(pr) ? pr : null };
}
function tkExcelScenarioSheet(XLSX, calc) {
  const pct=calc.selected, selected=tkOptisalRate(pct), ml=selected ? calc.fill*pct/100 : '';
  const fluid=ml==='' ? '' : ml*calc.price/calc.volume;
  const amount=fluid==='' ? '' : calc.set+fluid;
  const cell=(f,v,z)=>({t:typeof v==='number'?'n':'s',f,v,z});
  const end=2+tkOptisalRates.length;
  const lookup='MATCH(B3,$D$3:$D$'+end+',0)';
  const valid='ISNUMBER('+lookup+')';
  const pFormat='0.0" %"';
  const rows=[
    [calc.title],
    ['OPTISAL PLUS · Kostenrechnung, keine Anwendungsempfehlung.'],
    ['Konzentration auswählen',{t:typeof pct==='number'?'n':'s',v:pct??'',z:pFormat}],
    ['Einwirkzeit (Minuten)',cell('IFERROR(INDEX($E$3:$E$'+end+','+lookup+'),"")',selected?.minutes??'','0')],
    ['Fertige Lösung je Befüllung (L)',{t:'n',v:calc.fill/1000,z:'0.0### "L"'}],
    ['Konzentrat je Befüllung (ml)',cell('IF('+valid+',B5*1000*B3/100,"")',ml,tkMlFormat)],
    ['Nettopreis Konzentratgebinde (€)',calc.price],
    ['Inhalt Konzentratgebinde (L)',tkExcelLitres(calc.volume/1000)],
    ['Kosten Konzentrat je Befüllung (€)',cell('IF('+valid+',B6*B7/(B8*1000),"")',fluid,'0.00##')],
    ['Preis Rolle / Set inkl. ggf. Spender (€)',calc.set],
    ['Nettomaterialkosten je Befüllung (€)',cell('IF('+valid+',B9+B10,"")',amount,'0.00##')],
    ['Tücher je Rolle / Set (nominal)',calc.count],
    ['Netto pro Tuch (ct, ohne Verwurf)',cell('IF('+valid+',B11/B12*100,"")',amount===''?'':amount/calc.count*100,'0.00')],
    ['Wasseranteil rechnerisch (ml)',cell('IF('+valid+',B5*1000-B6,"")',ml===''?'':calc.fill-ml,tkMlFormat)],
    ['Wirkspektrum (Auszug)',cell('IFERROR(INDEX($F$3:$F$'+end+','+lookup+'),"")',selected?.spectrum??'')],
    ['Prüfbedingungen',cell('IFERROR(INDEX($G$3:$G$'+end+','+lookup+'),"")',selected?.condition??'')],
    [],
    ['Dieses Blatt rechnet neu. Die Kalkulation im ersten Blatt bleibt der ursprüngliche Export.'],
    ['Nur Materialkosten, ohne Personalaufwand. Es gelten Produktinformation und Hygieneplan.']
  ];
  rows[1][3]='Konzentration'; rows[1][4]='Minuten'; rows[1][5]='Wirkspektrum (Auszug)'; rows[1][6]='Prüfbedingungen';
  tkOptisalRates.forEach((r,i)=>{
    const row=rows[i+2];
    row[3]={t:'n',v:r.pct,z:pFormat}; row[4]=r.minutes; row[5]=r.spectrum; row[6]=r.condition;
  });
  const sheet=XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols']=[{wch:58},{wch:42},{wch:3},{wch:15},{wch:12},{wch:41},{wch:48}];
  sheet['!rows']=rows.map((_,i)=>({hpt:i===1?32:25}));
  return sheet;
}
function tkWriteBrandedWorkbook(XLSX,book,filename,rowStyles,scenario,editable) {
  const raw = XLSX.write(book,{type:'array',bookType:'xlsx'});
  const zip = XLSX.CFB.read(new Uint8Array(raw),{type:'array'});
  const parser=new DOMParser(), serializer=new XMLSerializer(), enc=new TextEncoder(), dec=new TextDecoder();
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const read=(name)=>{
    const part=XLSX.CFB.find(zip,name);
    if(!part) throw new Error('Bestandteil der Excel-Datei fehlt.');
    const doc=parser.parseFromString(dec.decode(part.content),'application/xml');
    if(doc.getElementsByTagName('parsererror').length) throw new Error('Excel-Teil ist nicht lesbar.');
    return {part,doc};
  };
  const save=({part,doc})=>{part.content=enc.encode(serializer.serializeToString(doc));part.size=part.content.length;};
  const add=(parent,name,attrs={})=>{
    const child=parent.ownerDocument.createElementNS(ns,name);
    for(const [k,v] of Object.entries(attrs)) child.setAttribute(k,String(v));
    parent.appendChild(child);return child;
  };
  const styles=read('/xl/styles.xml'), sd=styles.doc;
  const fonts=sd.getElementsByTagName('fonts')[0], fills=sd.getElementsByTagName('fills')[0], xfs=sd.getElementsByTagName('cellXfs')[0];
  const count=el=>el.setAttribute('count',String(el.children.length));
  const missingCells=editable.flatMap((c,j)=>(c.missing||[]).map(([row,zero])=>[XLSX.utils.encode_col(j+1)+row,zero]));
  const colors={blue:'FF102443',green:'FF44AD45',pale:'FFEDF6EE',soft:'FFF4F8FA',white:'FFFFFFFF'};
  const font=(size,color,bold=false)=>{
    const i=fonts.children.length, f=add(fonts,'font');
    if(bold) add(f,'b');
    add(f,'sz',{val:size});add(f,'color',{rgb:color});add(f,'name',{val:'Calibri'});count(fonts);return i;
  };
  const fill=color=>{
    const i=fills.children.length, f=add(add(fills,'fill'),'patternFill',{patternType:'solid'});
    add(f,'fgColor',{rgb:color});add(f,'bgColor',{indexed:64});count(fills);return i;
  };
  const normal=font(11,colors.blue), price=font(11,colors.blue,true), heading=font(11,colors.white), title=font(15,colors.blue);
  const filled={body:0,band:fill(colors.soft),price:fill(colors.pale),input:fill('FFE7F2FA'),head:fill(colors.blue),title:fill(colors.pale)};
  const ensureDxfs=()=>{
    let dxfs=sd.getElementsByTagName('dxfs')[0];
    if(!dxfs) {
      dxfs=add(sd.documentElement,'dxfs');
      const following=Array.from(sd.documentElement.children).find(el=>['tableStyles','colors','extLst'].includes(el.localName));
      if(following)sd.documentElement.insertBefore(dxfs,following);
    }
    return dxfs;
  };
  let missingStyle=null;
  if(missingCells.length) {
    const dxfs=ensureDxfs();
    missingStyle=dxfs.children.length;
    const pattern=add(add(add(dxfs,'dxf'),'fill'),'patternFill',{patternType:'solid'});
    add(pattern,'fgColor',{rgb:'FFFECACA'});
    add(pattern,'bgColor',{rgb:'FFFECACA'});
    count(dxfs);
  }
  const formats=sd.getElementsByTagName('numFmts')[0];
  const mlFormatIds=new Map();
  const mlDxfIds=new Map();
  const mlFormatId=code=>{
    if(!mlFormatIds.has(code)) {
      let entry=[...formats.children].find(el=>el.getAttribute('formatCode')===code);
      if(!entry) {
        const id=Math.max(163,...[...formats.children].map(el=>Number(el.getAttribute('numFmtId'))))+1;
        entry=add(formats,'numFmt',{numFmtId:id,formatCode:code});count(formats);
      }
      mlFormatIds.set(code,entry.getAttribute('numFmtId'));
    }
    return mlFormatIds.get(code);
  };
  const mlDxf=code=>{
    if(!mlDxfIds.has(code)) {
      const dxfs=ensureDxfs(), id=dxfs.children.length;
      add(add(dxfs,'dxf'),'numFmt',{numFmtId:mlFormatId(code),formatCode:code});
      count(dxfs);mlDxfIds.set(code,id);
    }
    return mlDxfIds.get(code);
  };
  const map=new Map(), original=[...xfs.children];
  const style=(base,role,volumeFormat)=>{
    const key=base+':'+role+':'+(volumeFormat||''); if(map.has(key)) return map.get(key);
    const idx=xfs.children.length, x=(original[base] || original[0]).cloneNode(true);
    if(volumeFormat) {x.setAttribute('numFmtId',mlFormatId(volumeFormat));x.setAttribute('applyNumberFormat','1');}
    x.setAttribute('fontId',String(role==='price' ? price : role==='head' ? heading : role==='title' ? title : normal));
    x.setAttribute('fillId',String(filled[role]));x.setAttribute('applyFont','1');x.setAttribute('applyFill','1');x.setAttribute('applyAlignment','1');
    const old=x.getElementsByTagName('alignment')[0];if(old)old.remove();
    add(x,'alignment',{vertical:'top',horizontal:role==='price'?'right':'left',wrapText:'1'});
    xfs.appendChild(x);map.set(key,idx);count(xfs);return idx;
  };
  for(let i=0;i<book.SheetNames.length;i++){
    const sheet=read('/xl/worksheets/sheet'+(i+1)+'.xml'), doc=sheet.doc;
    const mlRules=[], bookSheet=book.Sheets[book.SheetNames[i]];
    for(const cell of doc.getElementsByTagName('c')){
      const ref=cell.getAttribute('r');
      const source=bookSheet[ref];
      let volumeFormat;
      if(source?.z===tkMlFormat) {
        const whole=typeof source.v!=='number' || Number(source.v.toFixed(2))%1===0;
        volumeFormat=whole?tkMlIntegerFormat:tkMlFormat;
        if(i>0)mlRules.push({ref,whole});
      }
      const n=Number(ref.replace(/^[A-Z]+/,''));
      const editing=book.SheetNames[i]==='Werte ändern';
      const sourceCol=editable[XLSX.utils.decode_cell(ref).c-1];
      const isInput=sourceCol && ((n>=5&&n<=14&&(n!==9||!tkEditableUsesPreset(sourceCol)))||(n===21&&tkEditableUsesPreset(sourceCol)));
      const role=i===0 ? (rowStyles.prices.has(ref) ? 'price' : rowStyles.head.has(n) ? 'head' : n===1 ? 'title' : n%2===0 ? 'band' : 'body')
        : editing ? (n===1?'title':n===3?'head': isInput?'input': !ref.startsWith('A')&&n===19?'price':n%2===0?'band':'body')
        : (ref==='B13' ? 'price' : ref==='B3'?'input': n===1 ? 'title' : /^[D-G]2$/.test(ref) ? 'head' : n%2===0 ? 'band' : 'body');
      cell.setAttribute('s',String(style(Number(cell.getAttribute('s')||'0'),role,volumeFormat)));
    }
    if(book.SheetNames[i]==='Konzentration wählen' && scenario){
      const dv=doc.createElementNS(ns,'dataValidations');dv.setAttribute('count','1');
      const rule=add(dv,'dataValidation',{type:'list',allowBlank:1,showErrorMessage:1,errorStyle:'stop',sqref:'B3'});
      add(rule,'formula1').textContent='$D$3:$D$'+(2+tkOptisalRates.length);
      const data=doc.getElementsByTagName('sheetData')[0];data.after(dv);
    }
    if(book.SheetNames[i]==='Werte ändern'){
      const options=editable.flatMap((c,j)=>{
        const col=XLSX.utils.encode_col(j+1);
        if(tkEditableUsesPreset(c)) return [{ref:col+'21',items:c.volumes.map(v=>v[1]),restricted:true}];
        return ['Konzentrat in %','Konzentrat in ml','Vormischung'].includes(c.type)
          ? [{ref:col+'9',items:['1','2','5','6','10','20','25'],restricted:false}] : [];
      });
      if(options.length){
        const dv=doc.createElementNS(ns,'dataValidations');dv.setAttribute('count',String(options.length));
        for(const o of options) {
          const rule=add(dv,'dataValidation',{type:'list',allowBlank:1,showErrorMessage:o.restricted?1:0,sqref:o.ref});
          if(o.restricted) rule.setAttribute('errorStyle','stop');
          add(rule,'formula1').textContent='"'+o.items.join(',')+'"';
        }
        doc.getElementsByTagName('sheetData')[0].after(dv);
      }
      for(const [ref,zero] of missingCells.slice().reverse()) {
        const cf=doc.createElementNS(ns,'conditionalFormatting');
        cf.setAttribute('sqref',ref);
        const rule=add(cf,'cfRule',{type:'expression',dxfId:missingStyle,priority:missingCells.findIndex(m=>m[0]===ref)+1});
        add(rule,'formula').textContent='OR(NOT(ISNUMBER('+ref+')),'+ref+(zero?'<':'<=')+'0)';
        doc.getElementsByTagName('sheetData')[0].after(cf);
      }
    }
    // Keep the unit after formula recalculation or manual input without displaying a bare decimal separator.
    for(const [j,{ref,whole}] of mlRules.entries()) {
      const cf=doc.createElementNS(ns,'conditionalFormatting');
      cf.setAttribute('sqref',ref);
      const rule=add(cf,'cfRule',{type:'expression',dxfId:mlDxf(whole?tkMlFormat:tkMlIntegerFormat),priority:missingCells.length+j+1});
      add(rule,'formula').textContent='IF(ISNUMBER('+ref+'),MOD(ROUND('+ref+',2),1)'+(whole?'<>':'=')+'0,FALSE)';
      doc.getElementsByTagName('sheetData')[0].after(cf);
    }
    save(sheet);
  }
  save(styles);
  const result = XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true});
  const url = URL.createObjectURL(new Blob([result],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link=document.createElement('a');link.href=url;link.download=filename;
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
let tkXlsxLoader;
function tkLoadXlsx() {
  if (window.XLSX?.writeFile) return Promise.resolve(window.XLSX);
  if (!tkXlsxLoader) tkXlsxLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'vendor/xlsx.mini.min.js';
    script.onload = () => window.XLSX?.writeFile ? resolve(window.XLSX) : reject(new Error('Excel-Modul nicht verfügbar'));
    script.onerror = () => reject(new Error('Excel-Modul nicht verfügbar'));
    document.head.appendChild(script);
  }).catch(error => { tkXlsxLoader = null; throw error; });
  return tkXlsxLoader;
}
function tkXlsxValue(label, value) {
  // Numerische Beträge sind weiterverwendbar. Namen und Rechenwege bleiben Text.
  if (!/^(Netto|Materialkosten|Kosten je|Flüssigkeitskosten|Einwegspender|Tücher je|Verworfene Tücher|Fertige Lösung je Befüllung|Konzentrat je Befüllung)/.test(label)) return value;
  const m = /^(\d+(?:\.\d{3})*(?:,\d+)?)\s*(€|ct|L|ml)?$/.exec(value);
  if (!m) return value;
  const n = Number(m[1].replace(/\./g, '').replace(',', '.'));
  const z = m[2] === '€' ? '#,##0.00## "€"' : m[2] === 'ct' ? '#,##0.00 "ct"' : m[2] === 'L' ? '0.0### "L"' : m[2] === 'ml' ? tkMlFormat : '0';
  return Number.isFinite(n) ? {t:'n', v:n, z} : value;
}
async function tkDownloadExcel(button) {
  // Nur freigegebene Daten; ein unbepreister Wettbewerber erscheint ausschließlich im Rechenblatt.
  const model = tkReportModel({includeInstitution:false,forExcel:true});
  const scenario = tkExcelScenario();
  const editable = tkEditableColumns();
  button.disabled = true;
  try {
    const XLSX = await tkLoadXlsx();
    const columns = Math.max(2,...model.sections.map(sec=>sec.cols?.length||2));
    const blank=()=>Array(columns-1).fill(' ');
    const rows = [[model.title,...blank()]];
    if (editable.some(c=>c.missing?.length)) rows.push(['Fehlende Wettbewerberpreise im Blatt „Werte ändern“ in den roten Feldern ergänzen.',...blank()]);
    const head=new Set(), prices=new Set();
    const row=(entry,isHead=false)=>{
      rows.push(entry);
      if(isHead) head.add(rows.length);
    };
    model.sections.forEach(sec => {
      rows.push([]);
      row([sec.title,...blank()],true);
      if (sec.cols) row(sec.cols,true);
      if (sec.rows) sec.rows.forEach(([label, ...values]) => {
        values.forEach((value,i)=> {if(tkIsUnitPrice(label,value))prices.add(XLSX.utils.encode_cell({r:rows.length,c:i+1}));});
        row([label, ...values.map(value => tkXlsxValue(label, value))]);
      });
      if (sec.list) sec.list.forEach(value => row([value]));
    });
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet['!cols'] = [{wch:41},...Array.from({length:columns-1},()=>({wch:columns>2?39:83}))];
    sheet['!rows'] = rows.map((r,i)=>{
      const lines=Math.max(1,...r.map((v,j)=>{
        const str=(typeof v==='string' ? v : '');
        const width=j===0?37:columns>2?35:77;
        return str.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/width)),0);
      }));
      return { hpt:i===0?25:Math.max(17,lines*14+4) };
    });
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Tücher-Kalkulation');
    const filename = tkFilename().replace(/\.pdf$/, '.xlsx');
    if (scenario) XLSX.utils.book_append_sheet(book, tkExcelScenarioSheet(XLSX,scenario), 'Konzentration wählen');
    if (editable.length) XLSX.utils.book_append_sheet(book, tkMakeEditableSheet(XLSX,editable), 'Werte ändern');
    tkWriteBrandedWorkbook(XLSX, book, filename, {head,prices},scenario,editable);
  } catch (error) {
    alert('Excel-Download nicht möglich. Bitte lade die App online neu und versuche es erneut.');
  } finally { button.disabled = false; }
}
function tkVertraulichHtml(side) {
  const x = state.tk[side];
  return `<label class="tk-check"><input type="checkbox" data-tk-check="${side}.vertraulich" ${x.vertraulich ? 'checked' : ''}> Vertrauliche Bestandsdaten des Kunden</label>
    ${x.vertraulich ? `<label class="tk-check tk-sub"><input type="checkbox" data-tk-check="${side}.freigabe" ${x.freigabe ? 'checked' : ''}> Ausdrücklich für PDF und Excel freigegeben</label><p class="tk-hint">Ohne Freigabe bleiben die Zahlen in beiden Dateien ausgeblendet.</p>` : ''}`;
}
// Trockene Rollen/Sets aus Herstellerunterlagen. Keine Tränkkompatibilität ableiten.
// https://de-de.ecolab.com/offerings/incidin-dry-wipes-system/incidin-premium-wipes
// https://en-de.ecolab.com/-/media/Ecolab/Ecolab-Home/Documents/DocumentLibrary/Brochures/HC/DE-Healthcare/Produktkatalog/Sellsheet_Incidin_Wipes_FlexPack-pdf.pdf#page=2
// https://www.hartmann.info/de-de/produkte/desinfektion-und-hygiene/fl%C3%A4che/bode-x-wipes/bode-x-wipes-vliesrollen
// https://www.schuelke.com/de-de/produkte/911121/schuelke-wipes/
// https://www.bbraun.de/content/dam/catalog/bbraun/bbraunProductCatalog/S/AEM2015/de-de/b331/flyer-wipes-basicbag.pdf
// https://en-de.ecolab.com/-/media/Ecolab/Ecolab-Home/Documents/DocumentLibrary/Brochures/HC/DE-Healthcare/Produktdatenblaetter/flaechendesinfektion/Incidin_Premium_Wipes_HygPack_11-2017-pdf.pdf
const tkSchumacherRollCompany={id:'dr-schumacher',name:'Dr. Schumacher'};
const tkDryCatalog = [
  ...tkSetProdukte().flatMap(p=>{
    const sizes=(p.sizes||[]).filter(tkSizeTuecher);
    return sizes.length ? [{key:p.id,company:tkSchumacherRollCompany.id,name:p.name,sizes}] : [];
  }),
  {key:'bode-x-wipes-40', company:'bode', name:'BODE X-Wipes Vliesrolle (40 Tücher)', count:'40'},
  {key:'bode-x-wipes-basic-90', company:'bode', name:'BODE X-Wipes basic Vliesrolle (90 Tücher)', count:'90'},
  {key:'schuelke-wipes-111', company:'schuelke', name:'schülke wipes Vliestuchrolle (111 Tücher)', count:'111'},
  {key:'bbraun-basic-bag-120', company:'bbraun', name:'B. Braun Wipes Basic Bag (120 Tücher)', count:'120'},
  {key:'ecolab-incidin-premium', company:'ecolab', name:'Incidin™ Premium Wipes – Trockenrolle', count:'99'},
  {key:'ecolab-incidin-hygpack', company:'ecolab', name:'Incidin™ Premium Wipes HygPack', count:'99'},
  {key:'ecolab-incidin-flexpack', company:'ecolab', name:'Incidin™ Wipes FlexPack – Einwegset', count:'99'}
];
// Gebindegrößen aus Herstellerunterlagen; unbekannte Größen bleiben frei.
// Schülke 910112 / 912944 / 910931 / 914000; HARTMANN Bacillol- und Mikrobac-Produktseiten;
// B. Braun Meliseptol-Produktkatalog; Ecolab DACH Flowpack-Halter PIF und Dry Wipes Katalog.
const tkCompetitorPacks = {
  'sch-mikrozid-af-wipes':[['50','Premium Softpack · 50 Tücher'],['220','Jumbo Refill · 220 Tücher']],
  'sch-mikrozid-universal-wipes':[['100','Premium · 100 Tücher'],['80','Premium Maxi · 80 Tücher']],
  'sch-mikrozid-sensitive-wipes':[['50','Premium Softpack · 50 Tücher'],['100','Premium Softpack · 100 Tücher'],['80','Premium Maxi · 80 Tücher']],
  'sch-mikrozid-paaplus-wipes':[['50','Dose · 50 Tücher']],
  'bode-bacillol-af-tissues':[['80','Flowpack · 80 Tücher']],
  'bode-bacillol-tissues':[['100','Spenderdose · 100 Tücher']],
  'bode-bacillol-30-tissues':[['120','Flowpack · 120 Tücher'],['80','XL · 80 Tücher']],
  'bode-bacillol-zero':[['100','Flowpack · 100 Tücher'],['80','XL · 80 Tücher']],
  'bode-mikrobac-tissues':[['80','Flowpack · 80 Tücher'],['40','XXL · 40 Tücher']],
  'bode-mikrobac-virucidal':[['80','Flowpack · 80 Tücher']],
  'bb-meliseptol-wipes-sensitive':[['60','Nachfüllpackung · 60 Tücher'],['100','Flowpack · 100 Tücher'],['42','XL-Flowpack · 42 Tücher']],
  'bb-meliseptol-hbv-tuecher':[['100','Nachfüllpackung · 100 Tücher']],
  'eco-incidin-alcohol-wipe':[['100','Flowpack · 100 Tücher']],
  'eco-incidin-oxywipe-s':[['100','Flowpack · 100 Tücher']],
  'ecolab-incidin-hygpack':[['99','HygPack · 99 Tücher']]
};
function tkCompPacks(c) {
  const internal=c.typ==='trocken' && c.companyId===tkSchumacherRollCompany.id ? tkDryCatalog.find(p=>p.key===c.productId) : null;
  return internal ? internal.sizes.map(size=>[size,size]) : tkCompetitorPacks[c.productId] || [];
}
function tkCompPackCount(c,pack) {
  return c.typ==='trocken' && c.companyId===tkSchumacherRollCompany.id ? tkSizeTuecher(pack) : pack;
}
function tkCompCostOnly(key) { return ['eco-incidin-active','sch-perform','bode-dismozon-plus','sch-terralin-paa'].includes(key); }
function tkCompTitle(c) {
  return c.titel.trim() || (c.typ === 'trocken' ? c.fluidName.trim() : '');
}
function tkCompetitionRefIds(part) {
  const t=state.tk;
  return part === 'fluid' ? [t.d.fluidId].filter(Boolean)
    : [t.w.produktId,...['rtu1','rtu2'].filter(k=>t[k]?.on).map(k=>t[k].produktId)].filter(Boolean);
}
function tkCompetitionMatchKeys(part) {
  return [...new Set(tkCompetitionRefIds(part).flatMap(id=>(COMPETITOR_EQUIV[id] || []).map(([key])=>key)))];
}
function tkCompetitionProducts(part, type, fluidType='') {
  if (part === 'primary' && type === 'trocken') return tkDryCatalog;
  const isFluid = part === 'fluid';
  const matches = tkCompetitionMatchKeys(part);
  const order = new Map(matches.map((key,i)=>[key,i]));
  return Object.values(COMPETITOR_PRODUCTS).filter(p => p.area === 'surface' && (isFluid
    ? /Konzentrat|Granulat/i.test(p.kind) && !/Tücher|Wipes/i.test(p.kind)
    : /Desinfektionstücher/i.test(p.kind)))
    .sort((a,b) => (order.get(a.key) ?? 999)-(order.get(b.key) ?? 999) || a.name.localeCompare(b.name, 'de'));
}
function tkCompetitionCompany(id) { return id===tkSchumacherRollCompany.id ? tkSchumacherRollCompany.name : COMPETITOR_COMPANIES.find(c => c.id === id)?.name || ''; }
function tkCompetitionSelect(part, c) {
  const isFluid = part === 'fluid';
  const companyId = isFluid ? c.fluidCompany : c.companyId;
  const productId = isFluid ? c.fluidProductId : c.productId;
  const list = tkCompetitionProducts(part, c.typ, c.fluidTyp);
  const firms = new Set(list.map(p => p.company));
  const companies = COMPETITOR_COMPANIES.filter(x => firms.has(x.id)).map(x => [x.id,x.name]);
  const products = list.filter(p => p.company === companyId);
  const compare = isFluid || c.typ !== 'trocken';
  const prefer = new Set(compare ? tkCompetitionMatchKeys(part) : []);
  const equivalents = products.filter(p=>prefer.has(p.key));
  const rest = products.filter(p=>!prefer.has(p.key));
  const option = p=>`<option value="${escapeHtml(p.key)}" ${p.key===productId?'selected':''}>${escapeHtml(p.name + (isFluid && tkCompCostOnly(p.key) ? ' · Kosten je Befüllung' : ''))}</option>`;
  const group=(title,rows)=>rows.length ? `<optgroup label="${escapeHtml(title)}">${rows.map(option).join('')}</optgroup>` : '';
  const label = isFluid ? 'Konzentrat' : c.typ === 'trocken' ? 'Rolle / Set' : 'Vorgetränkte Tücher';
  const reference = compare && tkCompetitionRefIds(part).map(id=>PRODUCTS.find(p=>p.id===id)?.name).filter(Boolean).join(', ');
  return `<div class="tk-row">
    <label class="tk-field"><span>${label}: Hersteller</span>${tkSelect('data-tk-competitor-company="' + part + '"', companies, companyId, 'Individuell eingeben')}</label>
    ${companyId ? `<label class="tk-field"><span>${label}: Produkt</span>
      <select class="tk-select" data-tk-competitor-prod="${part}">
        <option value="">Individuell eingeben</option>
        ${group('Aus der Äquivalentliste', equivalents)}
        ${group(compare ? 'Weitere Katalogprodukte' : 'Rollen und Sets', rest)}
      </select>
    </label>` : ''}
  </div>${reference && equivalents.length ? `<p class="tk-hint">Äquivalentliste zu ${escapeHtml(reference)}. Eignung und Kombination für den konkreten Einsatz separat prüfen.</p>` : ''}`;
}
function tkCompetitionSelectUpdate(part, field, value) {
  const c = state.tk.c;
  const isFluid = part === 'fluid';
  const company = isFluid ? 'fluidCompany' : 'companyId';
  const product = isFluid ? 'fluidProductId' : 'productId';
  if (field === 'company') {
    c[company] = value;
    c[product] = '';
    if (!isFluid) {
      c.hersteller = tkCompetitionCompany(value);
      if (c.typ === 'trocken' && !c.fluidCompany && !c.fluidName &&
        tkCompetitionProducts('fluid',c.typ,c.fluidTyp).some(p=>p.company===value)) c.fluidCompany=value;
    }
  } else c[product] = value;
  const item = tkCompetitionProducts(part, c.typ, c.fluidTyp).find(p => p.company === c[company] && p.key === c[product]);
  c.freigabe = false;
  if (isFluid) {
    c.fluidName = item?.name || '';
    c.fluidTyp = item && tkCompCostOnly(item.key) ? 'kosten' : 'konzentrat'; c.fDirekt=''; c.volume='';
    c.fPreis = ''; const volumes=tkCompetitorVolumes[c.fluidProductId] || []; tkVolumeInput(c, volumes.find(v=>v[0]==='kanister-5'||v[0]==='kanister-6')?.[0] || ''); c.fuell = ''; c.fuellUnit = 'l'; c.fuellSource='oben';
    c.konzWeg = 'prozent'; c.volBezug = item?.key==='eco-incidin-pro' ? 'ja' : ''; c.konzMl = '';
  } else {
    c.titel = item?.name || '';
    c.wipeDimensions='';
    const packs = tkCompPacks(c); c.pack = packs.length===1 ? packs[0][0] : ''; c.stueck = tkCompPackCount(c,c.pack) || item?.count || ''; c.preis = ''; c.verworfen = '';
    c.spenderInkl = 'ja'; c.spenderPreis = '';
  }
}
const tkRtuSlots = ['rtu1','rtu2'];
function tkExtraDefault() {
  return { on:false, wipeDimensions:'', produktId:'', size:'', titel:'', stueck:'', preis:'', verworfen:'', vertraulich:false, freigabe:false, typ:'rtu' };
}
function tkExtraCards(t) {
  const active = tkRtuSlots.filter(k => t[k].on);
  const items = tkWipeProdukte().filter(p => p.category === 'surface' && /Desinfektion/i.test(p.kind+' '+p.name));
  return `<section class="advisor-card">
    <h2>Weitere gebrauchsfertige Tücher</h2>
    <p class="tk-hint">Bis zu drei gebrauchsfertige Produkte inklusive Hauptartikel. Selbst getränkte Tücher und Wettbewerber sind getrennte Optionen.</p>
    ${active.map((k,i) => {
      const row=t[k], p=items.find(x=>x.id===row.produktId);
      const n=p && row.size ? tkListPrice(p,row.size) : null;
      return `<div class="tk-konz">
        <p class="tk-label">Weiterer Artikel ${i+1}</p>
        <label class="tk-field"><span>Produkt</span>${tkSelect('data-tk-extra-prod="'+k+'"',items.map(x=>[x.id,x.name]),row.produktId,'Artikel auswählen')}</label>
        ${p ? `
          <label class="tk-field"><span>Packungsgröße</span>${tkSelect('data-tk-extra-size="'+k+'"',(p.sizes || []).map(x=>[x,x]),row.size,'Größe auswählen')}</label>
          ${tkField(k+'.preis','Nettopreis Packung €','',{})}
          ${n !== null ? `<button type="button" class="tk-pricehint" data-tk-useprice="${k}.preis" data-val="${n.toFixed(2).replace('.',',')}">Preisliste ${escapeHtml(state.priceList || '')}: ${tkMoney(n)} übernehmen</button>` : ''}
          ${row.stueck ? `<p class="tk-hint">${escapeHtml(row.stueck)} Tücher laut ausgewählter Packungsgröße</p>` : ''}
          ${tkWipeDimensionsField(k)}
          ${!tkSizeTuecher(row.size) ? tkField(k+'.stueck','Tücher je Packung','') : ''}
          ${t.verwurf ? tkField(k+'.verworfen','Verworfene Tücher je Packung','') : ''}
          <div class="tk-big"><span>Netto pro Tuch</span><strong id="tkExtra-${k}">–</strong><small id="tkExtraStep-${k}"></small></div>
          <details class="tk-more"><summary>Weitere Angaben (optional)</summary>${tkVertraulichHtml(k)}</details>
        ` : ''}
        <button type="button" class="secondary-button compact" data-tk-extra-remove="${k}">Artikel entfernen</button>
      </div>`;
    }).join('')}
    ${active.length < 2 ? '<button type="button" class="secondary-button compact" data-action="tk-extra-add">Weiteres Produkt hinzufügen</button>' : ''}
  </section>`;
}
function tkExtraSelect(k, product, size) {
  const t = state.tk;
  if (!tkRtuSlots.includes(k) || !t[k]?.on) return;
  const p = tkWipeProdukte().find(x => x.id === product && x.category === 'surface' && /Desinfektion/i.test(x.kind+' '+x.name));
  const selectedSize = p ? ((p.sizes || []).includes(size) ? size : (p.sizes || [])[0] || '') : '';
  t[k] = {...tkExtraDefault(), on:true, produktId:p?.id || '', size:selectedSize, titel:p?.name || '',
    stueck:tkSizeTuecher(selectedSize), preis:tkPreisAusListe(p, selectedSize),
    vertraulich:t[k].vertraulich, freigabe:false
  };
}
function tkSkuName(x, fallback) { return [x.titel.trim() || fallback,x.size].filter(Boolean).join(' · '); }
function tkCompetitionDefault() {
  return { typ:'rtu', wipeDimensions:'', rollSource:'markt', rollCustom:'', ownSetId:'', ownSetSize:'', priceFromOwn:false, pctSource:'oben', fuellSource:'oben', exportAus:false, companyId:'', productId:'', fluidCompany:'', fluidProductId:'', pack:'', volume:'', fDirekt:'', hersteller:'', titel:'', stueck:'', preis:'', spenderInkl:'ja', spenderPreis:'',
    fluidName:'', fluidTyp:'', fPreis:'', fInhalt:'', fInhaltUnit:'l', fuell:'', fuellUnit:'l',
    konzWeg:'prozent', prozent:'', volBezug:'', konzMl:'', verworfen:'', freigabe:false };
}
function tkCalcCompetition(c = state.tk.c) {
  if (c.typ === 'trocken') return tkCalcD(tkCompEffective(c));
  const err = {}, steps = [];
  const v = tkValidators(c, err), preis = v.money('preis'), stueck = v.count('stueck');
  const proTuch = preis !== null && stueck !== null ? preis / stueck : null;
  if (proTuch !== null) steps.push(tkMoney(preis) + ' ÷ ' + stueck + ' Tücher = ' + tkMoney4(proTuch));
  return { err, steps, preis, stueck, proTuch, ...tkVerwurf(c, stueck, preis, err, steps) };
}
function tkCompOwnRoll(c, id) {
  const product = tkSetProdukte().find(p => p.id === id);
  c.rollSource='own'; c.rollCustom=''; c.wipeDimensions='';
  c.companyId=''; c.productId=''; c.pack=''; c.hersteller='';
  c.ownSetId=product?.id || ''; c.ownSetSize=product?.sizes?.[0] || '';
  c.titel=product?.name || '';
  c.stueck=tkSizeTuecher(c.ownSetSize);
  c.preis=''; c.priceFromOwn=false; c.freigabe=false; c.verworfen='';
  c.spenderInkl='ja'; c.spenderPreis='';
}
function tkCompInheritedPct(t=state.tk) {
  const upper=t.d, n=tkNum(upper.prozent);
  return t.vergleich && upper.fluidTyp==='konzentrat' && upper.konzWeg==='prozent' &&
    Number.isFinite(n) && n>0 && n<=100 && (!tkOptisal(upper) || tkOptisalRate(n)!==undefined) ? n : null;
}
function tkCompInheritedFill(t=state.tk) {
  const d=t.d;
  if(!t.vergleich || !(d.fluidTyp==='rtu' || d.fluidTyp==='konzentrat' && d.konzWeg==='prozent')) return null;
  const n=tkFillLitres(tkDryInput(d));
  return n>0 ? n : null;
}
function tkCompUsesPercent(c) {
  return c.typ==='trocken' && c.fluidTyp==='konzentrat' && c.konzWeg==='prozent';
}
function tkCompEffective(c,t=state.tk) {
  if(!tkCompUsesPercent(c))return c;
  const x={...c};
  if(c.pctSource==='oben')x.prozent=tkCompInheritedPct(t) ?? '';
  if(c.fuellSource==='oben') { x.fuell=tkCompInheritedFill(t) ?? ''; x.fuellUnit='l'; }
  return x;
}
function tkCompExportBlocked(t=state.tk) {
  const c=t.c;
  return c.typ==='trocken' && t.d.vertraulich && !t.d.freigabe &&
    (c.priceFromOwn || tkCompUsesPercent(c) && (c.pctSource==='oben' || c.fuellSource==='oben' && tkCompInheritedFill(t)!==null));
}
function tkCompExportReady(t=state.tk,model=null) {
  if(!tkCompPdfEligible(t)) return false;
  const m=model || tkCalcCompetition(t.c);
  return m.proTuch !== null && !Object.keys(m.err).length;
}
function tkCompPdfEligible(t=state.tk) {
  const c=t.c;
  const selected=c.typ==='trocken' ? c.titel.trim() && c.fluidName.trim() : tkCompTitle(c);
  return t.wettbewerb && !tkCompExportBlocked(t) && Boolean(selected);
}
function tkCompExcelPlan(t=state.tk,model=null) {
  if(!tkCompPdfEligible(t))return null;
  const actual=model || tkCalcCompetition(t.c);
  if(tkCompExportReady(t,actual))return {missing:[]};
  if(Object.keys(actual.err).length)return null;
  const sample={...t.c}, missing=[];
  const need=(field,row,zero=false)=>{
    if(tkNum(sample[field])!==null)return;
    sample[field]='1'; // Local completeness check only; never exported.
    missing.push([row,zero]);
  };
  need('preis',6);
  if(sample.typ==='trocken') {
    if(sample.spenderInkl==='nein')need('spenderPreis',7,true);
    if(sample.fluidTyp==='kosten')need('fDirekt',13,true);
    else need('fPreis',8);
  }
  if(!missing.length)return null;
  const simulated=tkCalcCompetition(sample);
  return simulated.proTuch!==null && !Object.keys(simulated.err).length ? {missing}:null;
}
function tkCompCopyPrice(t=state.tk) {
  const c=t.c, d=t.d;
  return t.vergleich && c.rollSource==='own' && c.ownSetId && c.ownSetId===d.setId &&
    c.ownSetSize===d.setSize && (!d.vertraulich || d.freigabe) ? tkValidators(d,{}).money('preis') : null;
}
const tkManualRoll='__manual__';
function tkCompMarketRollFields(c) {
  const firms=new Set(tkDryCatalog.map(p=>p.company));
  const companies=[tkSchumacherRollCompany,...COMPETITOR_COMPANIES].filter(x=>firms.has(x.id)).map(x=>[x.id,x.name]);
  const products=tkDryCatalog.filter(p=>p.company===c.companyId).map(p=>[p.key,p.name]);
  const manual=[tkManualRoll,'Individuell eingeben'];
  return `<div class="tk-row">
    ${c.rollCustom!=='firma' ? `<label class="tk-field"><span>Hersteller der Rolle</span>${tkSelect('data-tk-roll-company',[...companies,manual],c.companyId,'Hersteller auswählen')}</label>` : ''}
    ${c.companyId && c.rollCustom!=='produkt' ? `<label class="tk-field"><span>Produkt</span>${tkSelect('data-tk-roll-product',[...products,manual],c.productId,'Rolle oder Set auswählen')}</label>` : ''}
  </div>
  ${c.rollCustom ? `${tkField('c.titel',c.rollCustom==='firma' ? 'Hersteller und Produkt' : 'Produkt (individuell)','', {text:true,wide:true})}
    <button type="button" class="tk-pricehint" data-action="tk-roll-back-to-catalog">Aus dem Katalog wählen</button>` : ''}
  ${c.productId==='ecolab-incidin-flexpack' ? '<p class="tk-hint">Trockenes 99er-Einwegset zum Befüllen. Produktinformation zur passenden Gebrauchslösung und Füllmenge beachten.</p>' : ''}`;
}
function tkCompRollFields(c) {
  const own=c.rollSource==='own', items=tkSetProdukte();
  const product=items.find(p=>p.id===c.ownSetId);
  return `<p class="tk-label">Rolle / Set</p>${tkSeg('c.rollSource', [['own','Eigenes System'],['markt','Wettbewerberrolle']])}
    ${own ? `
      <label class="tk-field"><span>Eigenes Set</span>${tkSelect('data-tk-own-roll',items.map(p=>[p.id,p.name]),c.ownSetId,'Set auswählen')}</label>
      ${product?.sizes?.length>1 ? `<label class="tk-field"><span>Setgröße</span>${tkSelect('data-tk-own-roll-size',product.sizes.map(z=>[z,z]),c.ownSetSize,'Größe auswählen')}</label>` : ''}
      <button type="button" class="tk-pricehint" data-action="tk-copy-own-roll-price" ${tkCompCopyPrice()===null?'hidden':''}>Setpreis von oben übernehmen</button>
    ` : tkCompMarketRollFields(c)}`;
}
function tkCompPercentFields(c) {
  return `<p class="tk-label">Konzentration für den Kostenvergleich</p>${tkSeg('c.pctSource',[['oben','Wie oben'],['eigen','Eigenen Wert wählen']])}
    ${c.pctSource==='oben' ? `<p class="tk-hint" id="tkCInheritedPct"></p>` : tkPercentQuick('c')}`;
}
function tkCompetitionCard() {
  const t = state.tk, c = t.c;
  const dry = c.typ === 'trocken', packs=tkCompPacks(c);
  return `<section class="advisor-card">
    <h2>Wettbewerber</h2>
    <p class="tk-label">Wettbewerbsprodukt eintragen?</p>${tkSeg('wettbewerb', [[false, 'Nein'], [true, 'Ja']])}
    ${t.wettbewerb ? `<p class="tk-label">System</p>${tkSeg('c.typ', [['rtu','Vorgetränkt'], ['trocken','Selbst getränkt']])}
      ${dry ? `
        ${tkCompetitionSelect('fluid', c)}
        ${!c.fluidProductId ? tkField('c.fluidName','Konzentrat (individuell)','', {text:true,wide:true}) : ''}
        ${c.fluidTyp === 'kosten' ? tkField('c.fDirekt','Nettokosten Konzentrat je Befüllung €','') + '<p class="tk-hint">Für dieses Präparat die Kosten der eingesetzten Menge direkt eingeben, nicht in ml umrechnen.</p>' : ''}
        ${c.fluidTyp === 'konzentrat' ? `
          ${tkCompetitorVolumes[c.fluidProductId] ? `<label class="tk-field"><span>Konzentratgebinde</span>${tkSelect('data-tk-competitor-volume',tkCompetitorVolumes[c.fluidProductId],c.volume,'Individuell eingeben')}</label>` : ''}
          ${tkField('c.fPreis','Nettopreis Konzentratgebinde €','')}
          ${c.volume ? '' : tkUnitField('c.fInhalt','c.fInhaltUnit','Inhalt des Konzentratgebindes','')}
        ` : ''}
        ${tkCompRollFields(c)}
      ` : tkCompetitionSelect('primary', c)}
      ${!dry && !c.productId ? `<div class="tk-row">${!c.companyId ? tkField('c.hersteller','Hersteller','', {text:true}) : ''}${tkField('c.titel','Produktname','', {text:true})}</div>` : ''}
      ${packs.length > 1 ? `<label class="tk-field"><span>Packungsgröße</span>${tkSelect('data-tk-competitor-pack',packs,c.pack,'Individuelle Menge eingeben')}</label>` : ''}
      ${tkWipeDimensionsField('c')}
      <div class="tk-row">${tkField('c.stueck', dry ? 'Tücher je Rolle/Set' : 'Tücher je Packung','z. B. 100')}${tkField('c.preis', dry ? 'Nettopreis Rolle/Set €' : 'Nettopreis Packung €','')}</div>
      ${dry ? `
        <p class="tk-label">Fällt ein zusätzlicher Einwegspender an?</p>${tkSeg('c.spenderInkl', [['ja','Nein / im Preis enthalten'], ['nein','Ja']])}
        ${c.spenderInkl === 'nein' ? tkField('c.spenderPreis','Zusätzlicher Spenderpreis je Befüllung €','') : ''}
        ${c.fluidTyp === 'konzentrat' ? `
          <p class="tk-label">Konzentratmenge berechnen</p>${tkSeg('c.konzWeg', [['prozent','Über Konzentration (%)'], ['ml','Konzentrat in ml direkt']])}
          ${c.konzWeg === 'ml' ? tkField('c.konzMl','Konzentrat je Befüllung (ml)','z. B. 30') : `
            ${tkCompPercentFields(c)}
            ${tkFillField('c')}
            <p class="tk-hint" id="tkCInheritedFill"></p>
            <button type="button" class="tk-pricehint" data-action="tk-copy-own-fill" hidden>Füllmenge von oben übernehmen</button>
            <p class="tk-hint">Nur zur Kostenrechnung. Steht die Konzentration nicht in Vol.-% fest, verwende stattdessen die tatsächliche Konzentratmenge in ml.</p>`}
        ` : ''}
      ` : ''}
      ${t.verwurf ? tkField('c.verworfen','Verworfene Tücher je Gebinde','') : ''}
      <div class="tk-big"><span>Wettbewerber · Netto pro Tuch</span><strong id="tkCBig">–</strong><small id="tkCNutz"></small></div>
      ${tkUseHtml('c','wirkung')}
      <ul class="tk-steps" id="tkCSteps"></ul>
      <p class="tk-warn" id="tkCOpen"></p>
      <label class="tk-check"><input type="checkbox" data-tk-check="c.exportAus" disabled> Wettbewerbsdaten in PDF und Excel übernehmen</label>
      <p class="tk-hint">Abwählbar. Fehlende Preise werden im PDF markiert. Sind die übrigen Angaben vollständig, lassen sich die Preise in Excel unter „Werte ändern“ nachtragen. Die Liste belegt keine Wirksamkeit oder Kompatibilität.</p>` : ''}
  </section>`;
}
const tkStorageKey='tkCalc3';
function tkReadDraft() {
  try { const saved=localStorage.getItem(tkStorageKey); if(saved!==null)return {raw:saved,legacy:false}; } catch {}
  try { return {raw:sessionStorage.getItem(tkStorageKey),legacy:true}; } catch {}
  return {raw:null,legacy:false};
}
function tkSave() {
  const serialized=JSON.stringify(state.tk);
  try {
    localStorage.setItem(tkStorageKey,serialized);
    try { sessionStorage.removeItem(tkStorageKey); } catch {}
  } catch {
    try { sessionStorage.setItem(tkStorageKey,serialized); } catch {}
  }
}
function tkDefault() {
  return {
    volumeInput:true, klinik:'', anschreibenEinrichtung:'', name:'', absender: state.repName || '', beispiel:false, vergleich:false, verwurf:false, wettbewerb:false, c:tkCompetitionDefault(), rtu1:tkExtraDefault(), rtu2:tkExtraDefault(),
    w: { wipeDimensions:'', produktId:'descosept-sensitive-wipes', size:'100 Tücher', titel:'DESCOSEPT SENSITIVE WIPES', stueck:'100', preis:tkPreisAusListe(PRODUCTS.find(x=>x.id==='descosept-sensitive-wipes'),'100 Tücher'), verworfen:'', vertraulich:false, freigabe:false, wechseln:false },
    d: { wipeDimensions:'', setId:'one-system-plus', setSize:'100 Tücher', titel:'ONE SYSTEM PLUS', stueck:'100', preis:'', spenderInkl:'ja', spenderPreis:'', fluidId:'optisal-plus', fluidName:'OPTISAL® PLUS', fluidTyp:'konzentrat', fluidSize:'5 L',
         fPreis:'', fInhalt:'5', fInhaltUnit:'l', fuell:'3', fuellUnit:'l', konzWeg:'prozent', prozent:'', volBezug:'ja', konzMl:'',
         verworfen:'', vertraulich:false, freigabe:false }
  };
}
function tkLoad() {
  let migrate=false, saved=null;
  const {raw,legacy}=tkReadDraft(), d=tkDefault();
  try { saved=raw ? JSON.parse(raw) : null; } catch {}
  const o=saved;
  if(o && typeof o==='object' && !Array.isArray(o)) {
    migrate=o.volumeInput!==true;
    state.tk={...d,...o,c:{...d.c,...o.c},rtu1:{...d.rtu1,...o.rtu1},rtu2:{...d.rtu2,...o.rtu2},
      w:{...d.w,...o.w},d:{...d.d,...o.d,fluidSize:o.d?.fluidSize || '',setSize:o.d?.setSize || ''}};
  } else state.tk=d;
  for (const x of [state.tk.d,state.tk.c]) {
    if (migrate && !tkFixedFill(x) && x.fluidTyp==='konzentrat' && x.konzWeg==='prozent' && (x.volBezug==='nein' || x.volBezug==='' && x.prozent)) {
      x.konzWeg='ml'; x.konzMl=''; x.freigabe=false;
    }
    delete x.volBezug;
    if(x.fuellUnit==='ml') { const l=tkFillLitres(x); x.fuell=l===null?'':String(l); }
    x.fuellUnit='l';
  }
  try {
    const old=saved?.c;
    if(old && !old.pctSource && old.prozent) state.tk.c.pctSource='eigen';
    if(old && !old.fuellSource && tkFillLitres(old)>0) state.tk.c.fuellSource='eigen';
  } catch {}
  state.tk.volumeInput=true;
  if(migrate || legacy || !saved) tkSave();
}
function tkCalcD(input = state.tk.d) {
  const s = tkDryInput(input);
  const err = {}; const steps = []; const open = []; const V = tkValidators(s, err);
  const preis = V.money('preis'); const stueck = V.count('stueck');
  if (preis === null && !err.preis) open.push('Preis der Rolle bzw. des Sets');
  if (stueck === null && !err.stueck) open.push('Tücher je Rolle bzw. Set');
  let spender = null;
  if (s.spenderInkl === 'ja') spender = 0;
  else if (s.spenderInkl === 'nein') { spender = V.money('spenderPreis', true); if (spender === null && !err.spenderPreis) open.push('Preis des zusätzlichen Einwegspenders (0 eintragen, wenn keiner anfällt)'); }
  else open.push('Einwegspender im Preis enthalten? (Ja/Nein)');
  // Flüssigkeit
  let fluid = null, mlKonz = null;
  const toMl = (f, unitField) => { const n = V.pos(f); return n === null ? null : n * (s[unitField] === 'l' ? 1000 : 1); };
  const fPreis = V.money('fPreis'); const inhaltMl = toMl('fInhalt', 'fInhaltUnit');
  if (s.fluidTyp === 'kosten') { fluid=V.money('fDirekt',true); if (fluid === null && !err.fDirekt) open.push('Nettokosten Konzentrat je Befüllung'); }
  else if (!s.fluidTyp) open.push('Art der Flüssigkeit (Konzentrat / gebrauchsfertig)');
  else {
    if (fPreis === null && !err.fPreis) open.push('Nettopreis des Flüssigkeitsgebindes');
    if (inhaltMl === null && !err.fInhalt) open.push('Inhalt des Flüssigkeitsgebindes');
    let usedMl = null;
    if (s.fluidTyp === 'konzentrat') {
      if (s.konzWeg === 'ml') {
        usedMl = V.pos('konzMl'); if (usedMl === null && !err.konzMl) open.push('Verwendete ml Konzentrat');
        if (usedMl !== null) steps.push(`Konzentrat (direkt eingegeben): ${tkNumFmt(usedMl)} ml`);
      } else {
        const fuellMl = toMl('fuell', 'fuellUnit'); const pr = V.pos('prozent');
        if (pr !== null && (pr > 100 || (tkOptisal(s) && !tkOptisalRate(pr)))) {
          err.prozent = tkOptisal(s) ? 'Bitte eine der dokumentierten OPTISAL-PLUS-Konzentrationen wählen.' : 'Höchstens 100 %.';
        }
        if (fuellMl === null && !err.fuell) open.push('Füllmenge der fertigen Lösung');
        if (pr === null && !err.prozent) open.push('Konzentration (%) für dieses System');
        if (fuellMl !== null && pr !== null && !err.prozent) {
          usedMl = fuellMl * pr / 100;
          steps.push(`Konzentrat: ${tkNumFmt(fuellMl)} ml fertige Lösung × ${tkNumFmt(pr)} % ÷ 100 = ${tkNumFmt(usedMl)} ml`);
        }
      }
    } else {
      usedMl = toMl('fuell', 'fuellUnit'); if (usedMl === null && !err.fuell) open.push('Verwendete Menge (Füllmenge)');
    }
    mlKonz = usedMl;
    if (usedMl !== null && fPreis !== null && inhaltMl !== null) {
      fluid = usedMl * (fPreis / inhaltMl);
      steps.push(`Flüssigkeitskosten: ${tkNumFmt(usedMl)} ml × (${tkMoney(fPreis)} ÷ ${tkNumFmt(inhaltMl)} ml) = ${tkMoney4(fluid)}`);
    }
  }
  const befuellung = preis !== null && spender !== null && fluid !== null ? preis + spender + fluid : null;
  if (befuellung !== null) steps.push(`Kosten je Befüllung: ${tkMoney(preis)} Rolle/Set${s.spenderInkl === 'nein' ? ` + ${tkMoney(spender)} Einwegspender` : ''} + ${tkMoney4(fluid)} Flüssigkeit = ${tkMoney4(befuellung)}`);
  const proTuch = befuellung !== null && stueck !== null ? befuellung / stueck : null;
  if (proTuch !== null) steps.push(`Netto pro Tuch: ${tkMoney4(befuellung)} ÷ ${stueck} Tücher = ${tkMoney4(proTuch)}`);
  return { err, steps, open, preis, stueck, spender, fluid, mlKonz, befuellung, proTuch, ...tkVerwurf(s, stueck, befuellung, err, steps) };
}
// Berichtsmodell für Vorschau und PDF – nur freigegebene Zahlen.
function tkReportModel({includeInstitution=true,forExcel=false}={}) {
  const t=state.tk, cols=[];
  const keep=x=>!x.vertraulich||x.freigabe;
  const short=(value,max=120)=> {
    const text=String(value||'').trim().replace(/\s+/g,' ');
    return text.length>max?text.slice(0,max-1)+'…':text;
  };
  const entry=(x,m,label,type,use,dry=false)=>{
    cols.push({x,m,label:label.split('\n').map(line=>short(line)).join('\n'),type,use,dry});
  };
  if(keep(t.w)) entry(t.w,tkCalcW(),tkSkuName(t.w,'Gebrauchsfertige Tücher'),'Gebrauchsfertig',tkRtuUse(t.w.produktId));
  for(const k of tkRtuSlots) {
    const x=t[k];
    if(x.on&&x.produktId&&keep(x)) entry(x,tkCalcCompetition(x),tkSkuName(x,'Gebrauchsfertige Tücher'),'Gebrauchsfertig',tkRtuUse(x.produktId));
  }
  if(t.vergleich&&keep(t.d)) {
    const x=tkDryInput(t.d);
    entry(x,tkCalcD(),x.titel||'Trockentuch-System','Selbst getränkt',tkLiquidUse(x),true);
  }
  if(!t.c.exportAus && (forExcel ? tkCompExportReady(t) : tkCompPdfEligible(t))) {
    const x=tkCompEffective(t.c), dry=x.typ==='trocken';
    const product=[...new Set([x.hersteller,x.titel].filter(Boolean))].join(' · ');
    const named=(maker,name)=>maker && !name.toLocaleLowerCase('de-DE').startsWith(maker.toLocaleLowerCase('de-DE')+' ') && name.toLocaleLowerCase('de-DE')!==maker.toLocaleLowerCase('de-DE')
      ? maker+' '+name : name;
    const maker=x.ownSetId?tkSchumacherRollCompany.name:x.hersteller;
    const fluid=named(tkCompetitionCompany(x.fluidCompany),x.fluidName.trim());
    const fluidLabel=x.volume?.startsWith('kanister-')?'Kanister':x.fluidTyp==='konzentrat'?'Konzentrat':'Flüssigkeit';
    const header=dry ? fluidLabel+': '+short(fluid,60)+'\nTücher: '+short(named(maker,x.titel.trim()),60) : product;
    entry(x,tkCalcCompetition(),header,
      dry?'Wettbewerbsvergleich · selbst getränkt':'Wettbewerbsvergleich · gebrauchsfertig',
      dry?tkLiquidUse(x):tkUnknownUse,dry);
  }
  const val=(value,format)=>value===null||value===undefined?'–':format(value);
  const pending='Bitte Preis nachtragen';
  let pricesMissing=false;
  const priceCell=(value,format=tkMoney)=>{
    if(!forExcel && value==null){pricesMissing=true;return pending;}
    return val(value,format);
  };
  const date=new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
  const institution=includeInstitution?short(tkInstitution()):'';
  const sections=forExcel?[{title:'Grundlage',rows:[['Datum',date]]}]:[];
  if(cols.length){
    const row=(name,fn)=>[name,...cols.map(fn)];
    const dry=cols.some(c=>c.dry);
    const rows=[row('System',c=>c.type),row('Einsatz',c=>c.use.use)];
    if(dry) rows.push(
      ...(forExcel ? [
        row('Flüssigkeit',c=>c.dry ? short(c.x.fluidName,80)||'–' : '–'),
        row('Inhalt Flüssigkeitsgebinde (L)',c=>{
          if(!c.dry || c.x.fluidTyp==='kosten')return '–';
          const volume=tkValidators(c.x,{}).pos('fInhalt');
          return tkExcelLitres(volume===null?null:volume*(c.x.fInhaltUnit==='l'?1:.001));
        }),
        row('Nettopreis Flüssigkeitsgebinde',c=>c.dry&&c.x.fluidTyp!=='kosten'?val(tkValidators(c.x,{}).money('fPreis'),tkMoney):'–')
      ] : [row('Flüssigkeit · Gebinde/Preis',c=>{
        if(!c.dry)return '–';
        const v=tkValidators(c.x,{}), size=v.pos('fInhalt'), price=v.money('fPreis');
        const parts=[short(c.x.fluidName,80)];
        if(c.x.fluidTyp==='kosten') {
          parts.push(priceCell(v.money('fDirekt',true),tkMoney4)+' je Befüllung');
        } else if(c.x.fluidTyp || c.x.fluidName) {
          if(size!==null) parts.push(tkNumFmt(size)+' '+(c.x.fInhaltUnit==='l'?'L':'ml'));
          parts.push(priceCell(price));
        }
        return parts.filter(Boolean).join(' · ')||'–';
      })]),
      row('Konzentration (Kalkulation)',c=>{
        if(!c.dry||c.x.fluidTyp!=='konzentrat')return '–';
        return c.x.konzWeg==='ml'?'Direkt in ml':val(tkConcentration(c.x),v=>tkNumFmt(v)+' %');
      })
    );
    rows.push(
      row('Wirkspektrum (Auszug)',c=>c.use.spectrum),
      row('Einwirkzeit zum Wirkspektrum',c=>c.use.time),
      row('Tuchmaße',c=>tkWipeDimensions(c.x)||'–'),
      row('Tücher je Packung / Set',c=>val(c.m.stueck,String)),
      row('Nettopreis Packung / Rolle / Set',c=>priceCell(c.m.preis))
    );
    if(dry) {
      rows.push(
        row('Fertige Lösung je Befüllung',c=>c.dry&&c.x.konzWeg!=='ml'&&c.x.fluidTyp!=='kosten'?val(tkFillLitres(c.x),tkLitres):'–'),
        row('Konzentrat je Befüllung (ml)',c=>c.dry&&c.x.fluidTyp==='konzentrat'?val(c.m.mlKonz,n=>tkNumFmt(n)+' ml'):'–'),
        row('Einwegspender zusätzlich',c=>c.dry?(c.x.spenderInkl==='nein'?priceCell(c.m.spender):val(c.m.spender,tkMoney)):'–'),
        row('Flüssigkeitskosten je Befüllung',c=>c.dry?val(c.m.fluid,tkMoney4):'–'),
        row('Materialkosten je Gebinde',c=>val(c.dry?c.m.befuellung:c.m.preis,tkMoney4))
      );
    }
    rows.push(row('Netto pro Tuch',c=>val(c.m.proTuch,tkCents)));
    if(t.verwurf) rows.push(row('Verworfene Tücher',c=>val(c.m.verworfen,String)),row('Netto pro nutzbarem Tuch',c=>val(c.m.proNutzbar,tkCents)));
    sections.push({title:'Vergleich: Einsatz und Nettomaterialkosten',cols:['',...cols.map(c=>c.label)],rows});
  }
  const notes=[tkUseNote,tkCostNote,'Stückpreis = Materialkosten (Packungspreis bzw. Rolle/Set + Flüssigkeit + ggf. Spender) ÷ Tuchzahl.'];
  if(cols.some(c=>c.dry))notes.push('Gleiche Konzentration bedeutet nicht gleiche Wirkung. Eignung der Kombination nach Herstellerangaben und Hygieneplan prüfen.');
  if(pricesMissing)notes.push('Bitte fehlende Preise nachtragen. Ohne vollständige Angaben wird kein Nettopreis pro Tuch ausgewiesen.');
  if(!cols.length)notes.push('Keine Produktdaten für den Export verfügbar.');
  if(t.beispiel)notes.push('Beispielrechnung mit angenommenen Werten, kein Kundenvergleich.');
  sections.push({title:'Hinweise zur Einordnung',list:notes});
  return {title:t.beispiel?'Materialkosten pro Tuch · Beispiel':'Materialkosten pro Tuch',date,institution,sections};
}
function tkArticleHeader(title, subtitle, action, editing, controls, prefix) {
  return `<div class="tk-artikel">
    <div><strong id="${prefix}Title">${escapeHtml(title)}</strong><small id="${prefix}Meta">${escapeHtml(subtitle)}</small></div>
    <button type="button" class="secondary-button compact" data-action="${action}" aria-expanded="${editing}" aria-controls="${controls}">${editing ? 'Fertig' : 'Artikel wechseln'}</button>
  </div>`;
}
function tkPiecePrice(prefix) {
  return `<div class="tk-big"><span>Netto pro Tuch</span><strong id="${prefix}Big">–</strong><small id="${prefix}Step"></small><small id="${prefix}Nutz"></small></div>`;
}
function tkDryArticleMeta(s) {
  const count = tkNum(s.stueck);
  const size = Number.isInteger(count) && count>0 ? tkNumFmt(count)+' Tücher' : '';
  return ['Selbst getränkte Tücher',size].filter(Boolean).join(' · ');
}
function tuecherScreen() {
  if (!state.tk) tkLoad();
  if (tkFixedFill(state.tk.d) && state.tk.d.konzWeg === 'ml') {
    state.tk.d.konzWeg = 'prozent'; state.tk.d.prozent = ''; tkSave();
  }
  const t = state.tk; const w = t.w; const s = t.d;
  const normalized = tkDryInput(s);
  for (const k of ['spenderInkl','stueck','fuell','fuellUnit']) if(s[k]!==normalized[k]) s[k]=normalized[k];
  if (t.c.typ === 'trocken' && ['', 'rtu'].includes(t.c.fluidTyp)) {
    if (t.c.fluidTyp === 'rtu') tkCompetitionSelectUpdate('fluid','product','');
    t.c.fluidTyp='konzentrat'; tkSave();
  }
  const wp = PRODUCTS.find(x => x.id === w.produktId);
  const wList = tkListPrice(wp, w.size);
  const G = tkGebindeW();
  const setP = PRODUCTS.find(x => x.id === s.setId);
  const setSize = s.setSize || setP?.sizes?.[0] || '';
  const setList = tkListPrice(setP, setSize);
  const fluP = PRODUCTS.find(x => x.id === s.fluidId);
  const ownFluidSizes = tkVolSizes(fluP);
  const fixedFill = tkFixedFill(s);
  const priceHint = (n, target) => n ? `<button type="button" class="tk-pricehint" data-tk-useprice="${target}" data-val="${n.toFixed(2).replace('.', ',')}">Preisliste ${escapeHtml(state.priceList || '')}: ${tkMoney(n)} übernehmen</button>` : '';
  return `<main class="page advisor-page tk-page">
    <div class="section-heading"><div><span class="eyebrow">Tücher-Kalkulator</span><h1>Netto pro Tuch</h1><p>Reine Materialkosten, ohne Personalaufwand. Eingaben bleiben in diesem Browser gespeichert. Bei einer Neuberechnung startet das Standardprodukt mit hinterlegter UVP.</p></div><button type="button" class="secondary-button" data-action="tk-clear">Neuberechnung</button></div>
    <section class="advisor-card">
      ${tkArticleHeader(w.titel || 'Artikel', [w.size, G].filter(Boolean).join(' · '), 'tk-wechseln', Boolean(w.wechseln), 'tkWEdit', 'tkW')}
      <div id="tkWEdit" ${w.wechseln ? 'class="tk-konz"' : 'hidden'}>${w.wechseln ? `
        ${tkSelect('data-tk-wprod', tkWipeProdukte().map(x => [x.id, x.name]), w.produktId, 'Artikel aus dem Sortiment')}
        ${wp && (wp.sizes || []).length > 1 ? tkSelect('data-tk-wsize', wp.sizes.map(z => [z, z]), w.size, 'Größe wählen') : ''}
        ${tkField('w.titel', 'Artikelname (frei änderbar)', '', {text:true, wide:true})}
        ${tkField('w.stueck', `Tücher je ${G}`, 'z. B. 100')}
      ` : ''}</div>
      ${tkWipeDimensionsField('w')}
      ${tkUseHtml('w', 'einsatz')}
      ${tkField('w.preis', `Nettopreis pro ${G} € *`, 'z. B. 5,00')}
      ${priceHint(wList, 'w.preis')}
      ${t.verwurf ? tkField('w.verworfen', `Verworfene Tücher je ${G}`, 'z. B. 5') : ''}
      ${tkPiecePrice('tkW')}
      ${tkUseHtml('w', 'wirkung')}
      <details class="tk-more"><summary>Weitere Angaben (optional)</summary>${tkVertraulichHtml('w')}</details>
    </section>
    ${tkExtraCards(t)}
    <section class="advisor-card">
      <p class="tk-label">Trockentuch-System vergleichen?</p>${tkSeg('vergleich', [[false, 'Nein'], [true, 'Ja']])}
      <p class="tk-label">Verworfene Tücher berücksichtigen?</p>${tkSeg('verwurf', [[false, 'Nein'], [true, 'Ja']])}
      ${t.verwurf ? '<p class="tk-hint">Pro System die verworfenen Tücher je Gebinde eintragen. Der normale Stückpreis bleibt stehen, zusätzlich erscheinen die Kosten pro nutzbarem Tuch.</p>' : ''}
    </section>
    ${t.vergleich ? `<section class="advisor-card" aria-label="Selbst getränkte Tücher">
      ${tkArticleHeader(s.titel || 'Trockentuch-System', tkDryArticleMeta(s), 'tk-dry-wechseln', Boolean(s.wechseln), 'tkDEdit', 'tkD')}
      <div id="tkDEdit" ${s.wechseln ? 'class="tk-konz"' : 'hidden'}>${s.wechseln ? `
        <label class="tk-field"><span>Rolle bzw. Set</span>${tkSelect('data-tk-set-prod', tkSetProdukte().map(x => [x.id, x.name]), s.setId, 'Individuelle Rolle / individuelles Set')}</label>
        ${setP && setP.sizes?.length > 1 ? `<label class="tk-field"><span>Setgröße</span>${tkSelect('data-tk-set-size', setP.sizes.map(z => [z,z]), setSize, 'Setgröße wählen')}</label>` : ''}
        ${!setP ? tkField('d.titel', 'Produkt (individuell)', 'z. B. eigene Tuchrolle', {text:true, wide:true}) : ''}
        ${tkField('d.stueck', 'Tücher je Rolle/Set', 'z. B. 100')}
      ` : ''}</div>
      ${tkWipeDimensionsField('d')}
      ${tkUseHtml('d', 'einsatz')}
      ${tkField('d.preis', 'Nettopreis Rolle/Set €', 'z. B. 4,00')}
      ${priceHint(setList, 'd.preis')}
      <p class="tk-label">Einwegspender im Preis enthalten?</p>${tkSeg('d.spenderInkl', [['ja', 'Ja'], ['nein', 'Nein']])}
      ${s.spenderInkl === 'nein' ? `${tkField('d.spenderPreis', 'Zusätzlicher Spenderpreis je Befüllung €', 'z. B. 1,20')}<p class="tk-hint">Nur eintragen, wenn tatsächlich ein zusätzlicher Einwegspender anfällt – sonst 0.</p>` : ''}
      <p class="tk-label">Flüssigkeit</p>
      ${tkSelect('data-tk-fluid', tkFluidProdukte().map(x => [x.id, x.name]), s.fluidId, 'Individuelle Flüssigkeit eingeben')}
      ${!fluP ? tkField('d.fluidName', 'Name der Flüssigkeit', 'Produktname', {text:true, wide:true}) : ''}
      ${tkSeg('d.fluidTyp', [['konzentrat', 'Konzentrat'], ['rtu', 'gebrauchsfertige Flüssigkeit']])}
      ${ownFluidSizes.length ? `<p class="tk-label">Gebinde der Flüssigkeit</p>${tkSelect('data-tk-fluid-size', ownFluidSizes.map(x => [x, x]), s.fluidSize, 'Gebinde auswählen')}` : ''}
      ${s.fluidTyp ? `${tkField('d.fPreis', s.fluidTyp === 'konzentrat' ? 'Nettopreis Konzentratgebinde €' : 'Nettopreis Gebinde €', 'z. B. 10,00')}
        ${s.fluidSize ? `<p class="tk-hint">Gebindeinhalt: ${escapeHtml(s.fluidSize)}</p>` : tkUnitField('d.fInhalt', 'd.fInhaltUnit', 'Inhalt des Gebindes', 'z. B. 1')}
        ${s.fluidSize ? priceHint(tkListPrice(fluP, s.fluidSize), 'd.fPreis') : ''}` : ''}
      ${fixedFill ? `
        ${tkOptisalDoseHtml()}
        <p class="tk-hint">${escapeHtml(tkLitres(tkNum(tkSetFill(s))))} fertige Lösung je Befüllung sind hinterlegt. Die benötigte Menge Konzentrat wird automatisch berechnet.</p>
      ` : s.fluidTyp === 'konzentrat' ? `
        <p class="tk-label">Konzentratmenge berechnen</p>${tkSeg('d.konzWeg', [['prozent', 'Über Konzentration (%)'], ['ml', 'Konzentrat in ml direkt']])}
        ${s.konzWeg === 'ml' ? tkField('d.konzMl', 'Tatsächlich verwendetes Konzentrat je Befüllung (ml)', 'z. B. 30') : `
          ${tkOptisal(s) ? tkOptisalDoseHtml()
            : tkPercentQuick('d')}
          ${tkUnitField('d.fuell','d.fuellUnit','Fertige Lösung je Befüllung','z. B. 3')}
          <p class="tk-hint">Nur zur Kostenrechnung. Steht die Konzentration nicht in Vol.-% fest, verwende stattdessen die tatsächliche Konzentratmenge in ml.</p>`}` : ''}
      ${s.fluidTyp === 'rtu' ? tkFillField('d') : ''}
      ${t.verwurf ? tkField('d.verworfen', 'Verworfene Tücher je Rolle/Set', 'z. B. 5') : ''}
      ${tkPiecePrice('tkD')}
      <ul class="tk-steps" id="tkDSteps"></ul>
      <p class="tk-warn" id="tkDOpen"></p>
      ${tkUseHtml('d', 'wirkung')}
      <details class="tk-more"><summary>Weitere Angaben (optional)</summary>${tkVertraulichHtml('d')}</details>
    </section>` : ''}
    ${tkCompetitionCard()}
    <section class="advisor-card"><h2>Kunden-Export</h2>
      <label class="tk-check"><input type="checkbox" data-tk-check="beispiel" ${t.beispiel ? 'checked' : ''}> Beispielrechnung (angenommene Werte, kein Kundenvergleich)</label>
      <p class="tk-label">Kundenvorschau</p><p class="tk-hint">${escapeHtml(tkCostNote)}</p><div id="tkPreview"></div>
      <div class="acq-send-actions"><button type="button" class="primary-button" data-action="tk-pdf">PDF herunterladen</button><button type="button" class="secondary-button" data-action="tk-excel">Excel herunterladen</button></div>
      <p class="tk-hint">Dateiname: ${tkFilename()}</p>
    </section>
    <section class="advisor-card"><h2>Anschreiben</h2>
      <div class="tk-row">${tkField('name', 'Name des Empfängers', 'z. B. Frau Muster', {text:true})}${tkField('absender', 'Absender', 'Dein Name', {text:true})}</div>
      ${tkField('anschreibenEinrichtung', 'Klinik / Einrichtung (optional, erscheint im Anschreiben und PDF)', 'z. B. Klinikum Musterstadt', {text:true})}
      <p class="tk-label">Betreff</p><p class="tk-betreff">${escapeHtml(TK_BETREFF)}</p>
      <textarea class="tk-mail" id="tkMail" rows="8" readonly></textarea>
      <div class="acq-send-actions"><button type="button" class="primary-button" data-action="tk-copy">Anschreiben kopieren</button></div>
      <p class="tk-hint">Die App sendet nichts. Hänge das PDF, die Excel-Datei oder beide Dateien in deinem Mailprogramm an.</p>
    </section>
  </main>`;
}
function tkUpdateResult() {
  if (!document.getElementById('tkPreview')) return;
  const t = state.tk; const w = tkCalcW(); const d = t.vergleich ? tkCalcD() : null;
  const c = t.wettbewerb ? tkCalcCompetition() : null;
  const ext = Object.fromEntries(tkRtuSlots.filter(k=>t[k].on).map(k=>[k,tkCalcCompetition(t[k])]));
  document.querySelectorAll('[data-tk-err]').forEach(el => {
    const p = el.dataset.tkErr; const [k, f] = p.includes('.') ? p.split('.') : [null, p];
    el.textContent = (k === 'w' ? w.err[f] : k === 'd' && d ? d.err[f] : k === 'c' && c ? c.err[f] : ext[k]?.err[f] || '') || '';
  });
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  Object.entries(ext).forEach(([k,m])=>{
    set('tkExtra-'+k, m.proTuch === null ? '–' : tkCents(m.proTuch));
    set('tkExtraStep-'+k, [m.steps[0], m.proNutzbar !== null ? 'Pro nutzbarem Tuch: '+tkCents(m.proNutzbar) : ''].filter(Boolean).join(' · '));
  });
  set('tkWBig', w.proTuch !== null ? tkCents(w.proTuch) : '–');
  set('tkWStep', w.proTuch !== null ? `${tkMoney(w.preis)} ÷ ${w.stueck} Tücher = ${tkMoney4(w.proTuch)}` : (w.preis === null ? `Nettopreis pro ${tkGebindeW()} eintragen` : ''));
  set('tkWNutz', w.proNutzbar !== null ? `Pro nutzbarem Tuch: ${tkCents(w.proNutzbar)} (${w.nutzbar} nutzbar)` : '');
  if (d) {
    set('tkDTitle', t.d.titel || 'Trockentuch-System');
    set('tkDMeta', tkDryArticleMeta(t.d));
    set('tkDBig', d.proTuch !== null ? tkCents(d.proTuch) : '–');
    set('tkDStep', d.proTuch !== null ? `${tkMoney4(d.befuellung)} ÷ ${d.stueck} Tücher = ${tkMoney4(d.proTuch)}` : (d.preis === null ? 'Nettopreis Rolle/Set eintragen' : ''));
    set('tkDNutz', d.proNutzbar !== null ? `Pro nutzbarem Tuch: ${tkCents(d.proNutzbar)} (${d.nutzbar} nutzbar)` : '');
    const ul = document.getElementById('tkDSteps'); if (ul) ul.innerHTML = d.steps.filter(x => !x.startsWith('Netto pro Tuch:')).map(x => `<li>${escapeHtml(x)}</li>`).join('');
    set('tkDOpen', d.open.length ? 'Noch offen: ' + d.open.join(' · ') : '');
  }
  if (c) {
    const consent = document.querySelector('[data-tk-check="c.exportAus"]');
    const ready=tkCompExportReady(t,c);
    const plan=tkCompExcelPlan(t,c);
    if (consent) {
      const pdfEligible=tkCompPdfEligible(t);
      consent.checked = pdfEligible && !t.c.exportAus; consent.disabled=!pdfEligible;
      const label=consent.parentElement.lastChild;
      label.textContent=!pdfEligible || plan ? ' Wettbewerbsdaten in PDF und Excel übernehmen' : ' Wettbewerbsdaten in PDF übernehmen';
    }
    const fill=tkCompInheritedFill(t), fillInput=document.querySelector('[data-tk="c.fuell"]');
    if(fillInput && t.c.fuellSource==='oben' && document.activeElement!==fillInput) fillInput.value=fill===null?'':tkLitres(fill);
    set('tkCInheritedFill', t.c.fuellSource==='oben' && fill!==null ? 'Von oben übernommen. Bei Bedarf hier ändern; nur für die Kostenrechnung.' : '');
    const copyFill=document.querySelector('[data-action="tk-copy-own-fill"]');
    if(copyFill) copyFill.hidden=fill===null||t.c.fuellSource==='oben';
    const inherited=tkCompInheritedPct(t);
    set('tkCInheritedPct', inherited===null ? 'Oben eine Konzentration auswählen oder hier einen eigenen Wert wählen.'
      : tkNumFmt(inherited)+' % von oben · nur zur Kostenberechnung');
    const copyPrice=document.querySelector('[data-action="tk-copy-own-roll-price"]');
    if(copyPrice) copyPrice.hidden=tkCompCopyPrice(t)===null;
    set('tkCBig', c.proTuch !== null ? tkCents(c.proTuch) : '–');
    set('tkCNutz', c.proNutzbar !== null ? 'Pro nutzbarem Tuch: ' + tkCents(c.proNutzbar) : '');
    const ul = document.getElementById('tkCSteps'); if (ul) ul.innerHTML = c.steps.map(x => '<li>' + escapeHtml(x) + '</li>').join('');
    let open = c.open?.length ? 'Noch offen: ' + c.open.join(' · ') : '';
    if (tkCompExportBlocked(t)) open += (open ? ' · ' : '') + 'Übernommene vertrauliche Werte bleiben ohne Freigabe oben vom Export ausgeschlossen.';
    if (!ready && !tkCompExportBlocked(t) && c.proTuch!==null && !tkCompTitle(t.c)) {
      open += (open ? ' · ' : '') + 'Für den Export bitte das Produkt auswählen oder benennen.';
    }
    set('tkCOpen', open);
  }
  for(const side of ['d','c']) {
    const el=document.getElementById('tkUse-'+side);
    if(el) el.innerHTML=tkUseDetails(tkUseForSide(side));
  }
  document.getElementById('tkPreview').innerHTML = tkPreviewHtml(tkReportModel());
  const m = tkAnschreibenExport(); const ta = document.getElementById('tkMail'); if (ta) ta.value = m.body;
}
function tkInstitution() { return String(state.tk.anschreibenEinrichtung||'').trim().replace(/\s+/g,' '); }
function tkAnschreibenExport() {
  const m = tkAnschreiben();
  const institution=tkInstitution();
  const header=institution?'An: '+institution+'\n\n':'';
  return { ...m, body: header + m.body.replace('Der Rechenweg steht in der PDF.', 'Der Rechenweg steht in der beigefügten Kalkulation.') };
}
function tuecherBind() {
  if (state.screen !== 'tuecher') return;
  const keep = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  const setPath = (path, val) => {
    const [k, f] = path.includes('.') ? path.split('.') : [null, path];
    if (path==='c.rollSource') {
      const c=state.tk.c;
      if(val!==c.rollSource) {
        if(val==='own') tkCompOwnRoll(c,'one-system-plus');
        else {
          c.rollSource='markt'; c.rollCustom=''; c.ownSetId=''; c.ownSetSize=''; c.priceFromOwn=false;
          tkCompetitionSelectUpdate('primary','company','');
        }
      }
    } else if (path==='c.pctSource') {
      const c=state.tk.c;
      if(val==='eigen' && !c.prozent) {
        const n=tkCompInheritedPct();
        c.prozent=n===null?'':String(n).replace('.',',');
        c.prozentIndividuell=n!==null && ![.5,1,1.5,2].includes(n);
      }
      c.pctSource=val;
      c.freigabe=false;
    } else if (f==='prozentwahl' && (k==='c'||k==='d')) {
      const x=state.tk[k];
      const individual=val==='individuell';
      if(!individual || !x.prozentIndividuell) x.prozent=individual?'':val;
      x.prozentIndividuell=individual;
      if(k==='c') x.freigabe=false;
      if(k==='d' && state.tk.c.pctSource==='oben') state.tk.c.freigabe=false;
    } else if (path === 'c.fluidTyp' && state.tk.c.fluidTyp !== val) {
      const c=state.tk.c;
      const manualName=c.fluidProductId ? '' : c.fluidName;
      c.fluidTyp=val;
      if (c.fluidCompany && !tkCompetitionProducts('fluid',c.typ,val).some(p=>p.company===c.fluidCompany)) c.fluidCompany='';
      tkCompetitionSelectUpdate('fluid','product',''); c.fluidName=manualName;
    } else if (path === 'c.typ' && state.tk.c.typ !== val) {
      // Preise und Freigabe nicht in einen anderen Systemtyp übernehmen.
      const { companyId, productId, hersteller, titel } = state.tk.c;
      state.tk.c = {...tkCompetitionDefault(), typ:val, fluidTyp:val === 'trocken' ? 'konzentrat' : '', hersteller:companyId ? '' : hersteller, titel:productId ? '' : titel};
    } else {
      if (k) state.tk[k][f] = val; else state.tk[f] = val;
      if(path==='c.preis') state.tk.c.priceFromOwn=false;
      if(path==='c.fuell') { state.tk.c.fuellSource='eigen'; state.tk.c.fuellUnit='l'; }
      if(k==='d' && state.tk.c.pctSource==='oben' && ['prozent','konzWeg','fluidTyp','vertraulich','freigabe'].includes(f)) state.tk.c.freigabe=false;
      if (path === 'd.prozent' && tkFixedFill(state.tk.d)) state.tk.d.konzWeg = 'prozent';
      if (path === 'c.hersteller') {
        state.tk.c.companyId = ''; state.tk.c.productId = '';
        const select = $('[data-tk-competitor-company="primary"]'); if (select) select.value = '';
        $('[data-tk-competitor-prod="primary"]')?.closest('label')?.remove();
      }
      if (path === 'c.titel' || path === 'c.fluidName') {
        const part = f === 'titel' ? 'primary' : 'fluid';
        state.tk.c[part === 'primary' ? 'productId' : 'fluidProductId'] = '';
        const select = $('[data-tk-competitor-prod="' + part + '"]'); if (select && !(f==='titel' && state.tk.c.typ==='trocken')) select.value = '';
      }
      if (k === 'c' && f !== 'freigabe' || path === 'wettbewerb' && !val) state.tk.c.freigabe = false;
    }
    if (path === 'vergleich' && state.tk.c.pctSource==='oben') state.tk.c.freigabe=false;
    if (path === 'vergleich' && val) {
      const d = state.tk.d;
      if (!d.preis && d.setId) {
        const p = PRODUCTS.find(x => x.id === d.setId);
        d.preis = tkPreisAusListe(p, d.setSize || p?.sizes?.[0]);
      }
      if (!d.fPreis && d.fluidSize) d.fPreis = tkPreisAusListe(PRODUCTS.find(x => x.id === d.fluidId), d.fluidSize);
    }
    tkSave();
  };
  document.querySelectorAll('[data-tk]').forEach(el => {
    const path = el.dataset.tk;
    const isFill=path==='d.fuell'||path==='c.fuell';
    el.addEventListener('input', () => { setPath(path, isFill ? el.value.replace(/\s*l$/i,'') : el.value); tkUpdateResult(); });
    if(isFill) {
      const show=()=>{const v=tkNum(el.value.replace(/\s*l$/i,'')); if(v!==null&&Number.isFinite(v)&&v>0) el.value=tkLitres(v);};
      show();
      el.addEventListener('focus',()=>{el.value=el.value.replace(/\s*l$/i,''); el.select();});
      el.addEventListener('blur',show);
      return;
    }
    if (!tkMoneyInputKeys.has(path.split('.').at(-1))) return;
    if (el.value.trim()) el.value = tkFormatPriceInput(el.value);
    else el.placeholder = '0,00 €';
    el.addEventListener('blur', () => {
      const shown = tkFormatPriceInput(el.value);
      if (shown !== el.value) { el.value = shown; tkUpdateResult(); }
    });
  });
  document.querySelectorAll('[data-tk-set]').forEach(b => b.addEventListener('click', () => { const v = b.dataset.val; setPath(b.dataset.tkSet, v === 'true' ? true : v === 'false' ? false : v); keep(); }));
  $('[data-action="tk-extra-add"]')?.addEventListener('click', () => {
    const k=tkRtuSlots.find(key=>!state.tk[key].on); if (k) state.tk[k]={...tkExtraDefault(),on:true};
    tkSave(); keep();
  });
  document.querySelectorAll('[data-tk-extra-remove]').forEach(el=>el.addEventListener('click', () => {
    if (tkRtuSlots.includes(el.dataset.tkExtraRemove)) state.tk[el.dataset.tkExtraRemove]=tkExtraDefault();
    tkSave(); keep();
  }));
  document.querySelectorAll('[data-tk-extra-prod]').forEach(el=>el.addEventListener('change', () => {
    tkExtraSelect(el.dataset.tkExtraProd,el.value,''); tkSave(); keep();
  }));
  document.querySelectorAll('[data-tk-extra-size]').forEach(el=>el.addEventListener('change', () => {
    const k=el.dataset.tkExtraSize; tkExtraSelect(k,state.tk[k].produktId,el.value); tkSave(); keep();
  }));
  for(const [selector,kind] of [['[data-tk-roll-company]','company'],['[data-tk-roll-product]','product']]){
    $(selector)?.addEventListener('change',e=>{
      const c=state.tk.c, value=e.target.value, manual=value===tkManualRoll;
      tkCompetitionSelectUpdate('primary',kind,manual?'':value);
      c.rollCustom=manual?(kind==='company'?'firma':'produkt'):'';
      c.priceFromOwn=false; c.spenderPreis='';
      tkSave(); keep();
    });
  }
  $('[data-action="tk-roll-back-to-catalog"]')?.addEventListener('click',()=>{
    const c=state.tk.c, kind=c.rollCustom==='firma'?'company':'product';
    c.rollCustom=''; tkCompetitionSelectUpdate('primary',kind,'');
    c.priceFromOwn=false; c.spenderPreis=''; tkSave(); keep();
  });
  $('[data-tk-own-roll]')?.addEventListener('change',e=>{
    tkCompOwnRoll(state.tk.c,e.target.value); tkSave(); keep();
  });
  $('[data-tk-own-roll-size]')?.addEventListener('change',e=>{
    const c=state.tk.c;
    c.wipeDimensions=''; c.ownSetSize=e.target.value; c.stueck=tkSizeTuecher(c.ownSetSize);
    c.preis=''; c.priceFromOwn=false; c.freigabe=false; tkSave(); keep();
  });
  $('[data-action="tk-copy-own-roll-price"]')?.addEventListener('click',()=>{
    const price=tkCompCopyPrice(); if(price===null)return;
    const c=state.tk.c;
    c.preis=String(price).replace('.',','); c.priceFromOwn=true; c.freigabe=false; tkSave(); keep();
  });
  $('[data-tk-competitor-volume]')?.addEventListener('change', e => {
    const c=state.tk.c, value=e.target.value;
    tkVolumeInput(c,value); c.fPreis=''; c.freigabe=false; tkSave(); keep();
  });
  $('[data-tk-competitor-pack]')?.addEventListener('change', e => {
    const c=state.tk.c, value=e.target.value;
    c.wipeDimensions=''; c.pack=value; c.stueck=tkCompPackCount(c,value); c.preis=''; c.freigabe=false; tkSave(); keep();
  });
  document.querySelectorAll('[data-tk-competitor-company]').forEach(el => el.addEventListener('change', () => {
    tkCompetitionSelectUpdate(el.dataset.tkCompetitorCompany, 'company', el.value); tkSave(); keep();
  }));
  document.querySelectorAll('[data-tk-competitor-prod]').forEach(el => el.addEventListener('change', () => {
    tkCompetitionSelectUpdate(el.dataset.tkCompetitorProd, 'product', el.value); tkSave(); keep();
  }));
  $('[data-action="tk-copy-own-fill"]')?.addEventListener('click',()=>{
    if(tkCompInheritedFill()===null)return;
    const c=state.tk.c; c.fuellSource='oben'; tkSave(); keep();
  });
  document.querySelectorAll('[data-tk-check]').forEach(el => el.addEventListener('change', () => {
    const path=el.dataset.tkCheck;
    setPath(path,path==='c.exportAus' ? !el.checked : el.checked); keep();
  }));
  document.querySelectorAll('[data-tk-useprice]').forEach(b => b.addEventListener('click', () => { setPath(b.dataset.tkUseprice, b.dataset.val); keep(); }));
  for (const [action,side] of [['tk-wechseln','w'],['tk-dry-wechseln','d']]) {
    const selector=`[data-action="${action}"]`;
    $(selector)?.addEventListener('click', () => {
      state.tk[side].wechseln = !state.tk[side].wechseln;
      tkSave(); keep(); $(selector)?.focus({preventScroll:true});
    });
  }
  $('[data-tk-wprod]')?.addEventListener('change', e => {
    const w = state.tk.w; const p = PRODUCTS.find(x => x.id === e.target.value);
    w.wipeDimensions=''; w.produktId = e.target.value; w.preis = '';
    if (p) { w.titel = p.name; w.size = (p.sizes || []).find(z => /100/.test(z)) || (p.sizes || [])[0] || ''; w.stueck = tkSizeTuecher(w.size); w.preis = tkPreisAusListe(p, w.size); }
    else { w.titel = ''; w.size = ''; w.stueck = ''; }
    tkSave(); keep();
  });
  $('[data-tk-wsize]')?.addEventListener('change', e => { const w = state.tk.w; w.wipeDimensions=''; w.size = e.target.value; w.stueck = tkSizeTuecher(w.size); w.preis = tkPreisAusListe(PRODUCTS.find(x => x.id === w.produktId), w.size); tkSave(); keep(); });
  $('[data-tk-set-prod]')?.addEventListener('change', e => {
    const s = state.tk.d; const p = PRODUCTS.find(x => x.id === e.target.value);
    s.wipeDimensions=''; s.setId = e.target.value; s.titel = p?.name || ''; s.setSize = p?.sizes?.[0] || '';
    s.stueck = tkSizeTuecher(s.setSize); s.preis = tkPreisAusListe(p, s.setSize);
    s.spenderInkl = tkSetFill(s) ? 'ja' : ''; s.spenderPreis = '';
    s.fuell = tkSetFill(s); s.fuellUnit = 'l'; s.prozent = ''; s.prozentIndividuell=false; s.konzMl = '';
    s.volBezug = tkOptisal(s) ? 'ja' : '';
    tkSave(); keep();
  });
  $('[data-tk-set-size]')?.addEventListener('change', e => {
    const s = state.tk.d; s.wipeDimensions=''; s.setSize = e.target.value; s.stueck = tkSizeTuecher(s.setSize);
    s.preis = tkPreisAusListe(PRODUCTS.find(x => x.id === s.setId), s.setSize); tkSave(); keep();
  });
  $('[data-tk-fluid]')?.addEventListener('change', e => {
    const s = state.tk.d; const p = PRODUCTS.find(x => x.id === e.target.value);
    s.fluidId = e.target.value; s.fluidName = p?.name || ''; s.fluidTyp = p ? (/konzentrat/i.test(p.kind) ? 'konzentrat' : 'rtu') : '';
    if (tkSetFill(s)) { s.fuell=tkSetFill(s); s.fuellUnit='l'; if(!s.spenderInkl) s.spenderInkl='ja'; }
    s.konzWeg = 'prozent'; s.prozent = ''; s.prozentIndividuell=false; s.konzMl = ''; s.volBezug = tkOptisal(s) ? 'ja' : '';
    const sizes = tkVolSizes(p);
    const canister = sizes.find(z=>/^5\s*l$/i.test(z)) || sizes.find(z=>/^6\s*l$/i.test(z));
    const otherCanister = sizes.find(z=>{const m=volumePattern.exec(z); return m && m[2].toLowerCase()==='l' && Number(m[1].replace(',','.'))>=2.5;});
    tkApplyFluidSize(s, canister || otherCanister || (s.fluidTyp==='konzentrat' ? '' : sizes[0] || ''));
    tkSave(); keep();
  });
  $('[data-tk-fluid-size]')?.addEventListener('change', e => {
    tkApplyFluidSize(state.tk.d, e.target.value); tkSave(); keep();
  });
  document.querySelectorAll('.tk-more').forEach((dd, i) => { if ((state.tkOpen || {})[i]) dd.open = true; dd.addEventListener('toggle', () => { state.tkOpen = state.tkOpen || {}; state.tkOpen[i] = dd.open; }); });
  $('[data-action="tk-pdf"]')?.addEventListener('click', () => tkDownloadPdf());
  $('[data-action="tk-excel"]')?.addEventListener('click', e => tkDownloadExcel(e.currentTarget));
  $('[data-action="tk-copy"]')?.addEventListener('click', async e => {
    const m = tkAnschreibenExport(); const txt = `Betreff: ${m.subject}\n\n${m.body}`; const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(txt); }
    catch (err) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove(); }
    btn.textContent = 'Kopiert ✓'; setTimeout(() => { btn.textContent = 'Anschreiben kopieren'; }, 2000);
  });
  $('[data-action="tk-clear"]')?.addEventListener('click', () => {
    if(!confirm('Neuberechnung starten? Die aktuelle Kalkulation wird gelöscht.'))return;
    state.tk=tkDefault(); state.tkOpen={};
    try { localStorage.removeItem(tkStorageKey); } catch {}
    try { sessionStorage.removeItem(tkStorageKey); } catch {}
    tkSave(); render(); window.scrollTo(0,0);
  });
  tkUpdateResult();
}

Object.assign(window, { tkDefault, tkLoad, tkCalcD, tkReportModel, tuecherScreen, tkUpdateResult, tuecherBind });
if (state.screen === 'tuecher') render();
})();
