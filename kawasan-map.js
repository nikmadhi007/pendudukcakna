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
      layer.on('click',event=>choose(layer,event.latlng,false));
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
    reset();
  } catch {
    message.textContent='Sempadan terperinci gagal dimuatkan. Lihat peta ringkas di bawah atau muat semula halaman.';
  }
}
function refreshMap(){requestAnimationFrame(()=>{if(map && mapHost.offsetWidth)map.invalidateSize();else startMap()})}
window.addEventListener('hashchange',refreshMap);refreshMap();