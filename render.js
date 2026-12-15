//render loop
let ticks=0;   //comptador frames
let play=true; //inicial: simulation on/off

//loop renderització frames
(function anima(){
  requestAnimationFrame(anima);

  //clear canvas
  ctx.clearRect(0,0,canvas.width,canvas.height);

  //dibuixa eixos x y z
  (function(){
    ctx.strokeStyle="black";
    ctx.fillStyle="black";

    {//dibuixa eixos
      //return;
      //eix x
      ctx.beginPath();
      ctx.moveTo(...calcula_punt_canvas( 10,0,0));
      ctx.lineTo(...calcula_punt_canvas(-10,0,0));
      ctx.stroke();
      ctx.closePath();

      //eix y
      ctx.beginPath();
      ctx.moveTo(...calcula_punt_canvas(0, 10,0));
      ctx.lineTo(...calcula_punt_canvas(0,-10,0));
      ctx.stroke();
      ctx.closePath();

      //eix z
      ctx.beginPath();
      ctx.moveTo(...calcula_punt_canvas(0,0, 10));
      ctx.lineTo(...calcula_punt_canvas(0,0,-10));
      ctx.stroke();
      ctx.closePath();
    }

    {//dibuixa un cub
      //return;
      ctx.beginPath();
      ctx.strokeStyle='red';

      ctx.moveTo(...calcula_punt_canvas(-10,-10,-10));
      ctx.lineTo(...calcula_punt_canvas(10,-10,-10));
      ctx.lineTo(...calcula_punt_canvas(10,-10,10));
      ctx.lineTo(...calcula_punt_canvas(-10,-10,10));
      ctx.lineTo(...calcula_punt_canvas(-10,-10,-10));

      ctx.moveTo(...calcula_punt_canvas(-10,10,-10));
      ctx.lineTo(...calcula_punt_canvas(10,10,-10));
      ctx.lineTo(...calcula_punt_canvas(10,10,10));
      ctx.lineTo(...calcula_punt_canvas(-10,10,10));
      ctx.lineTo(...calcula_punt_canvas(-10,10,-10));

      ctx.moveTo(...calcula_punt_canvas(-10,-10,-10));
      ctx.lineTo(...calcula_punt_canvas(-10,10,-10));

      ctx.moveTo(...calcula_punt_canvas(-10,-10,10));
      ctx.lineTo(...calcula_punt_canvas(-10,10,10));

      ctx.moveTo(...calcula_punt_canvas(10,-10,-10));
      ctx.lineTo(...calcula_punt_canvas(10,10,-10));

      ctx.moveTo(...calcula_punt_canvas(10,-10,10));
      ctx.lineTo(...calcula_punt_canvas(10,10,10));

      ctx.stroke();
      ctx.closePath();
    }

    {//dibuixa ticks numèrics als eixos
      let dibuixa_text = (typeof showCoordinates === 'undefined' || showCoordinates);
      for(let i=-10;i<=10;i++){
        if(i==0) continue;
        let p0 = calcula_punt_canvas(i, 0.1,0);
        let p1 = calcula_punt_canvas(i,-0.1,0);
        ctx.beginPath();
        ctx.strokeStyle='black';
        ctx.moveTo(...p0);
        ctx.lineTo(...p1);
        ctx.stroke();
        if(dibuixa_text){
          let text=`(${i},0,0)`;
          let m = ctx.measureText(text);
          ctx.fillText(text, p1[0]-m.width/2, p1[1]-5);
        }
        ctx.closePath();
      }
      for(let i=-10;i<=10;i++){
        if(i==0) continue;
        let p0 = calcula_punt_canvas( 0.1,i,0);
        let p1 = calcula_punt_canvas(-0.1,i,0);
        ctx.beginPath();
        ctx.moveTo(...p0);
        ctx.lineTo(...p1);
        ctx.stroke();
        if(dibuixa_text){
          let text=`(0,${i},0)`;
          let m = ctx.measureText(text);
          ctx.fillText(text, p1[0]-m.width, p1[1]+5);
        }
        ctx.closePath();
      }
      for(let i=-10;i<=10;i++){
        if(i==0) continue;
        let p0 = calcula_punt_canvas(0, 0.1,i);
        let p1 = calcula_punt_canvas(0,-0.1,i);
        ctx.beginPath();
        ctx.moveTo(...p0);
        ctx.lineTo(...p1);
        ctx.stroke();
        if(dibuixa_text){
          let text=`(0,0,${i})`;
          let m = ctx.measureText(text);
          ctx.fillText(text, p1[0]-m.width, p1[1]+6);
        }
        ctx.closePath();
      }
    }
  })();

  //visualització del camp elèctric (graella 2D al pla z=0)
  if(typeof showField !== 'undefined' && showField){
    const zPla = 0;
    const pas = 2;
    for(let x=-10; x<=10; x+=pas){
      for(let y=-10; y<=10; y+=pas){
        //camp elèctric net al punt (suma de contribucions)
        let Ex=0, Ey=0, Ez=0;
        for(let i=0;i<particules.length;i++){
          const E = particules[i].camp_electric({x,y,z:zPla});
          Ex += E.x; Ey += E.y; Ez += E.z;
        }
        const mag = Math.hypot(Ex,Ey,Ez);
        if(mag === 0) continue;

        //longitud visual fixa per veure direcció; la intensitat es codifica amb alpha
        const L = 0.8; //unitats món
        const dx = (Ex/mag)*L;
        const dy = (Ey/mag)*L;
        const dz = (Ez/mag)*L;

        const p0 = calcula_punt_canvas(x, y, zPla);
        const p1 = calcula_punt_canvas(x+dx, y+dy, zPla+dz);

        //color segons intensitat (logarítmica, robusta per magnituds molt petites/grans)
        const logMag = Math.log10(mag);
        const alpha = Math.max(0.25, Math.min(0.95, 0.55 + logMag * 0.04));
        ctx.beginPath();
        ctx.strokeStyle = `rgba(0, 255, 255, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.moveTo(...p0);
        ctx.lineTo(...p1);
        ctx.stroke();

        //cap de fletxa
        const ang = Math.atan2(p1[1]-p0[1], p1[0]-p0[0]);
        const ah = 4; //px
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p1[0]-ah*Math.cos(ang-0.5), p1[1]-ah*Math.sin(ang-0.5));
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p1[0]-ah*Math.cos(ang+0.5), p1[1]-ah*Math.sin(ang+0.5));
        ctx.stroke();
        ctx.closePath();
      }
    }
  }

  //actualitza estat i redibuixa cada partícula
  particules.forEach(p=>{
    p.update();
  });

  //mostra logs cada 100 frames
  if(play && ticks%100==0){
    //suma energia cinètica totes les partícules
    const Ec = particules.map(p=>p.energia_cinetica).sum();
    //energia potencial elèctrica total (factor 0.5 per evitar doble comptatge de parelles)
    const Ep = 0.5 * particules.map(p=>p.energia_potencial_electrica).sum();
    const Et = Ec + Ep;

    //potència radiada total (Larmor) amb escala aplicada
    let P = 0;
    for(let i=0;i<particules.length;i++){
      const p = particules[i];
      if(p.carrega === 0) continue;
      const a2 = p.a.x*p.a.x + p.a.y*p.a.y + p.a.z*p.a.z;
      if(a2 === 0) continue;
      P += (μ0 * p.carrega*p.carrega * a2) / (6 * π * c);
    }
    const radiationScale = (typeof parametres_simulacio !== 'undefined' && parametres_simulacio.radiation) ? (parametres_simulacio.radiationScale || 0) : 0;
    const Pscaled = P * radiationScale;

    dom.Ec_total.innerHTML = Ec.toExponential(2);
    if(dom.Ep_total) dom.Ep_total.innerHTML = Ep.toExponential(2);
    if(dom.E_total)  dom.E_total.innerHTML  = Et.toExponential(2);
    if(dom.P_rad)    dom.P_rad.innerHTML    = Pscaled.toExponential(2);

    //busca la partícula amb la velocitat més alta
    dom.v_max.innerHTML = Math.max(...particules.map(p=>p.v.length)).toExponential(2);
    //comptador frames
    dom.frames.innerHTML = ticks;
  }

  ticks++; //seguent frame
})();
