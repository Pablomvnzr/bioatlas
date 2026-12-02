export function mapAppearanceScript(dark: boolean) {
  const background = dark ? '#171e1b' : '#e3e8e2';
  const surface = dark ? '#222c26' : '#fcfbf7';
  const text = dark ? '#e8ede6' : '#293831';
  const css = `html,body,#map{background:${background}!important;color-scheme:${dark ? 'dark' : 'light'}}
    .leaflet-tile-pane{filter:${dark ? 'invert(1) hue-rotate(180deg) saturate(.45) brightness(.72) contrast(.9)' : 'saturate(.65)'}}
    .leaflet-control-zoom a,.leaflet-control-attribution,.leaflet-tooltip{background:${surface}!important;color:${text}!important;border-color:${dark ? '#4b5d50' : '#cbd3cb'}!important}
    .leaflet-control-attribution a{color:${dark ? '#b0cdb8' : '#3e6555'}!important}`;
  return `(function(){var s=document.getElementById('bioatlas-appearance');if(!s){s=document.createElement('style');s.id='bioatlas-appearance';document.head.appendChild(s);}s.textContent=${JSON.stringify(css)};})();true;`;
}
