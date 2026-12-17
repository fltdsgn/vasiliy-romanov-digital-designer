/* One stationary optical field for the whole scrolling row. */
window.createVibeLens = function(lens) {
  const enabled = matchMedia('(min-width: 601px) and (prefers-reduced-motion: no-preference)');
  const ns = 'http://www.w3.org/2000/svg';
  function make(tag, attributes) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }
  const svg = make('svg', {width:0, height:0, 'aria-hidden':'true'});
  svg.style.position = 'absolute';
  const filter = make('filter', {id:'vibe-optics', x:0, y:0, width:'100%', height:'100%',
    'color-interpolation-filters':'sRGB'});
  svg.append(filter);
  document.body.append(svg);
  const field = make('feImage', {preserveAspectRatio:'none', result:'field'});
  filter.append(field);
  const channels = ['r','g','b'].map((name, i) => {
    const warp = make('feDisplacementMap', {in:'SourceGraphic', in2:'field',
      xChannelSelector:'R', yChannelSelector:'G', result:'warp'+name});
    const matrix = Array(20).fill(0);
    matrix[i * 6] = 1;
    matrix[18] = 1;
    filter.append(warp, make('feColorMatrix', {in:'warp'+name, values:matrix.join(' '), result:name}));
    return warp;
  });
  const add = (a,b,result) => make('feComposite', {in:a,in2:b,operator:'arithmetic',k2:1,k3:1,result});
  const blur = make('feGaussianBlur', {in:'rgb',edgeMode:'duplicate',result:'soft'});
  filter.append(add('r','g','rg'),add('rg','b','rgb'),blur,
    make('feColorMatrix', {in:'field',values:'0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0',result:'mask'}),
    make('feComposite',{in:'soft',in2:'mask',operator:'in',result:'edges'}),
    make('feComposite',{in:'rgb',in2:'mask',operator:'out',result:'center'}),
    add('edges','center','output'));

  function resize() {
    const w = lens.clientWidth, h = lens.clientHeight;
    if (!enabled.matches || !w || !h) {
      lens.style.removeProperty('filter');
      return;
    }
    // Red and green store source offsets. Blue blends in directional blur.
    const tablet = matchMedia('(max-width: 1200px)').matches;
    const zone = Math.min(w * (tablet ? .20 : .24), 450);
    const scale = Math.min(h * .31, 300) * (tablet ? .55 : 1);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(canvas.width,canvas.height);
    for (let x=0; x<canvas.width; x++) {
      const u = (x+.5)/canvas.width;
      const t = Math.max(0, 1 - Math.min(u,1-u)*w/zone);
      const bend = t*t;
      for (let y=0; y<canvas.height; y++) {
        const v = (y+.5)/canvas.height;
        const i = (y*canvas.width+x)*4;
        pixels.data[i] = 128 + (u<.5 ? 1 : -1)*bend*(18+42*(.8-v));
        pixels.data[i+1] = 128 + (.79-v)*bend*155;
        pixels.data[i+2] = 255*t*t*(3-2*t);
        pixels.data[i+3] = 255;
      }
    }
    ctx.putImageData(pixels,0,0);
    channels.forEach((node,i) => node.setAttribute('scale',scale*(1+(i-1)*.095)));
    blur.setAttribute('stdDeviation', Math.min(20,w*.012)*(tablet ? .55 : 1)+' '+(tablet ? 1.65 : 3));
    for (const el of [filter,field]) { el.setAttribute('x',0); el.setAttribute('y',0); el.setAttribute('width',w); el.setAttribute('height',h); }
    filter.setAttribute('filterUnits','userSpaceOnUse');
    field.setAttribute('href',canvas.toDataURL());
    lens.style.filter = 'url(#vibe-optics)';
  }
  new ResizeObserver(resize).observe(lens);
  enabled.addEventListener('change',resize);
  resize();
};
