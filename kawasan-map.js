const mapHost = document.querySelector('#street-map');
let map;
async function startMap() {
  if (map || !mapHost.offsetWidth || !window.L) return;
  const message = document.querySelector('#map-status');
  const select = document.querySelector('#district');
  const colors = {'N.05':'#19714d','N.06':'#a95305','N.07':'#235eaa'};
  map = L.map(mapHost,{scrollWheelZoom:false}).setView([6.16,102.29],12);
  const roads = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  L.control.scale({imperial:false}).addTo(map);
  const google = document.querySelector('#google-map');
  function link(point) { google.href='https://www.google.com/maps/search/?api=1&query='+point.lat.toFixed(6)+','+point.lng.toFixed(6); }
  link(map.getCenter());
  try {
    const response = await fetch('./data/pengkalan-chepa.geojson');
    if (!response.ok) throw Error();
    const data = await response.json();
    const layers = new Map();
    let selected;
    function style(feature) {return {color:colors[feature.properties.code_dun],weight:2,fillOpacity:0.13}}
    function choose(layer,point,zoom) {
      if(selected) group.resetStyle(selected);
      selected=layer;
      const info=layer.feature.properties;
      select.value=info.code_dm;
      layer.setStyle({color:'#242e33',weight:4,fillColor:colors[info.code_dun],fillOpacity:.32}).bringToFront();
      message.textContent=info.dm+' · '+info.dun;
      const directory=document.querySelector('#map-directory');
      directory.hidden=false;
      directory.href='#dun-'+info.code_dun.slice(-2);
      if(zoom) map.fitBounds(layer.getBounds(),{padding:[24,24],maxZoom:16});
      link(point);
    }
    const group=L.geoJSON(data,{style,onEachFeature(feature,layer){
      const info=feature.properties;
      layers.set(info.code_dm,layer);
      let options=document.getElementById('group-'+info.code_dun);
      if(!options){options=document.createElement('optgroup');options.id='group-'+info.code_dun;options.label=info.dun;select.append(options)}
      options.append(new Option(info.dm,info.code_dm));
      layer.bindTooltip(info.dm+' · '+info.dun,{sticky:true});
      layer.on('click',event=>{if(filing){L.DomEvent.stopPropagation(event);place(layer,event.latlng)}else choose(layer,event.latlng,false)});
    }}).addTo(map);
    function reset(){
      if(selected) group.resetStyle(selected);
      selected=null;select.value='';
      map.fitBounds(group.getBounds(),{padding:[12,12]});link(map.getCenter());
      message.textContent='32 daerah mengundi · Pilih kawasan untuk melihat butiran.';
      document.querySelector('#map-directory').hidden=true;
    }
    select.onchange=()=>{const layer=layers.get(select.value);if(layer)choose(layer,layer.getBounds().getCenter(),true);else reset()};
    document.querySelector('#reset-view').onclick=reset;
    document.querySelector('#show-overlay').onchange=e=>{if(e.target.checked)group.addTo(map);else group.remove()};
    select.addEventListener('change',()=>{document.querySelector('#show-overlay').checked=true;group.addTo(map)});
    const byId=id=>document.getElementById(id);
    const form=byId('concern-form'), toggle=byId('concern-toggle'), recipient=byId('recipient');
    let filing=false, marker, locationInfo;
    function clearPin(){
      if(marker) marker.remove();
      marker=null; locationInfo=null;
      byId('send-options').disabled=true;
      byId('pin-info').textContent='Zum masuk dan sentuh lokasi kejadian dalam sempadan berwarna.';
    }
    toggle.onclick=()=>{
      filing=!filing;
      toggle.textContent=filing?'Keluar daripada mod aduan':'Failkan aduan';
      toggle.setAttribute('aria-pressed',String(filing));form.hidden=!filing;
      select.disabled=filing;byId('show-overlay').disabled=filing;byId('reset-view').disabled=filing;
      mapHost.style.cursor=filing?'crosshair':'';
      clearPin();
      if(filing){group.addTo(map);byId('show-overlay').checked=true;map.scrollWheelZoom.enable();mapHost.scrollIntoView({block:'center'})}
      else map.scrollWheelZoom.disable();
    };
    function place(layer,point){
      choose(layer,point,false);
      if(marker)marker.remove();
      marker=L.circleMarker(point,{radius:7,color:'white',weight:3,fillColor:'#b51e39',fillOpacity:1,interactive:false}).addTo(map);
      const info=layer.feature.properties;
      locationInfo=info.dm+' · '+info.dun+'\nhttps://www.google.com/maps/search/?api=1&query='+point.lat.toFixed(6)+','+point.lng.toFixed(6);
      byId('pin-info').textContent=info.dm+' · '+info.dun+' · '+point.lat.toFixed(6)+', '+point.lng.toFixed(6)+' · Sentuh semula untuk ubah pin.';
      recipient.replaceChildren(new Option('Pilih mukim selepas mengesahkan lokasi',''));
      for(const row of document.querySelectorAll('#dun-'+info.code_dun.slice(-2)+' tbody tr')){
        const number=row.querySelector('a[href^="tel:"]').href.replace(/\D/g,'');
        recipient.add(new Option(row.cells[0].textContent+' — '+row.cells[1].textContent,number));
      }
      byId('send-options').disabled=false;
    }
    map.on('click',()=>{if(filing){clearPin();byId('pin-info').textContent='Lokasi di luar kawasan liputan. Pilih lokasi dalam sempadan berwarna.'}});
    form.onsubmit=e=>{
      e.preventDefault();if(!locationInfo)return;
      const category=byId('concern-category').value;
      const body=category+'\n'+locationInfo+'\n\n'+byId('concern-details').value.trim();
      if(e.submitter?.value==='private'){
        if(!recipient.value){recipient.focus();recipient.setCustomValidity('Pilih mukim penerima terlebih dahulu.');recipient.reportValidity();recipient.setCustomValidity('');return}
        window.open('https://wa.me/'+recipient.value+'?text='+encodeURIComponent(body),'_blank','noopener');
      }else{
        const url=new URL('https://github.com/nikmadhi007/pendudukcakna/issues/new');
        url.searchParams.set('title',category+' — '+select.selectedOptions[0].textContent);
        url.searchParams.set('body',body);window.open(url,'_blank','noopener');
      }
    };
    reset();if(location.hash==='#file-concern'&&!filing)toggle.click();
  } catch {
    message.textContent='Sempadan terperinci gagal dimuatkan. Lihat peta ringkas di bawah atau muat semula halaman.';
  }
}
function refreshMap(){requestAnimationFrame(()=>{if(map && mapHost.offsetWidth)map.invalidateSize();else startMap()})}
window.addEventListener('hashchange',refreshMap);refreshMap();