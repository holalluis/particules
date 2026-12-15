class Particula{
  constructor(x,y,z,radi,massa,carrega){
    //magnituds escalars
    this.massa   = massa||0;   //kilograms
    this.carrega = carrega||0; //coulombs
    this.radi    = radi||0;    //metres
    this.spin    = 0;          //spin TODO

    //magnituds vectorials
    this.r = new Vector(x||0,y||0,z||0); //posició (m)
    this.v = new Vector(0,0,0);          //velocitat (m/s)
    this.a = new Vector(0,0,0);          //acceleració (m/s^2)
    this.F = new Vector(0,0,0);          //suma de forces rebudes (N)

    //propietats no físiques
    this.simbol=""; //string
    this.color=(function(q){
      if(q==0){return "rgba(  0,   0, 255, 0.5)"}
      if(q<0 ){return "rgba(255,   0,   0, 0.5)"}
      if(q>0 ){return "rgba(255, 255, 255, 0.5)"}
    })(this.carrega);
  }

  //calcula totes les forces rebudes
  //elèctriques, magnètiques, Lennard-Jones (curt abast) i gravitatòria
  update_forces(){ //->Void
    //forces elèctriques rebudes de les altres partícules
    //cada altra càrrega t'empeny o t'estira
    let forces_electriques = particules.map(P=>{
      return this.força_electrica(P); //Vector
    });

    //forçes magnètiques rebudes de les altres partícules
    let forces_magnetiques = particules.map(P=>{
      return this.força_magnetica(P); //Vector
    });

    //força de Lennard-Jones (interacció de curt abast entre partícules no-electrons, p.ex. nucleons)
    let forces_lj = particules.map(P=>{
      if(P.constructor === Electro || this.constructor === Electro) return new Vector(0,0,0);
      return this.força_lennard_jones(P); //Vector
    });

    //repulsió efectiva de Pauli (estabilització quàntica aproximada per electrons)
    let forces_pauli = particules.map(P=>{
      return this.força_pauli(P); //Vector
    });

    //força de la gravetat de la Terra
    let gravetat = this.força_gravetat();

    //agrupa totes les forces
    let forces = [
      ...forces_electriques,
      ...forces_magnetiques,
      ...forces_lj,
      ...forces_pauli,
      gravetat,
    ]; //array de vectors

    //suma totes les forces (suma tots els vectors)
    let F = this.F;
    F.x = forces.map(f=>f.x).sum();
    F.y = forces.map(f=>f.y).sum();
    F.z = forces.map(f=>f.z).sum();
  }

  //calcula acceleració: a=F/m (vector)
  /*
    nota: si la partícula no té massa no tindrà acceleració, es mourà a la
    velocitat de la llum
  */
  update_acceleracio(){ //->Void
    let m = this.massa; //massa (kg)
    let a = this.a; //acceleració (vector)
    let F = this.F; //suma de forces (vector)
    a.x = F.x/m||0;
    a.y = F.y/m||0;
    a.z = F.z/m||0;
  }

  //pèrdua d'energia per radiació de càrrega accelerada (Larmor, no relativista)
  //P = μ0*q^2*a^2/(6*pi*c)
  aplica_radiacio(){ //->Void
    if(typeof parametres_simulacio === 'undefined' || !parametres_simulacio.radiation) return;
    const q = this.carrega;
    if(q === 0) return;
    const a2 = this.a.x*this.a.x + this.a.y*this.a.y + this.a.z*this.a.z;
    if(a2 === 0) return;

    const P = (μ0 * q*q * a2) / (6 * π * c); //W (J/s)
    const dt = (parametres_simulacio.radiationScale ?? 1);
    const dE = P * dt;
    if(!(dE > 0)) return;

    const Ec = this.energia_cinetica;
    if(Ec <= 0) return;
    this.energia_cinetica = Math.max(0, Ec - dE);
  }

  //calcula velocitat partícula
  //v = v0 + a
  update_velocitat(){ //->Void
    let vel = this.v; //velocitat (vector)
    let acc = this.a; //acceleració (vector)
    vel.x += acc.x;
    vel.y += acc.y;
    vel.z += acc.z;

    //amortiment numèric (dissipa energia perquè el sistema pugui relaxar-se)
    const damping = (typeof parametres_simulacio !== 'undefined' && parametres_simulacio.damping) ? parametres_simulacio.damping : 0;
    if(damping > 0){
      const f = Math.max(0, 1 - damping);
      vel.x *= f;
      vel.y *= f;
      vel.z *= f;
    }

    //comprova que la partícula no passi de la velocitat de la llum
    let v = vel.length;
    if(v>c){
      let rao = c/v;
      vel.x *= rao;
      vel.y *= rao;
      vel.z *= rao;
    }
  }

  //calcula posició partícula
  //x = x0 + v
  update_posicio(){ //->Void
    let pos = this.r;
    let vel = this.v;
    pos.x += vel.x;
    pos.y += vel.y;
    pos.z += vel.z;
  }

  //calcula xocs amb altres partícula o parets
  update_colisions(){ //->Void
    let pos  = this.r;
    let vel  = this.v;
    let R    = this.radi;
    //col·lisió amb parets
    if(pos.x < -10 ){ vel.x=+Math.abs(vel.x); pos.x=-10; } //xoc vs paret esquerra
    if(pos.x > +10 ){ vel.x=-Math.abs(vel.x); pos.x= 10; } //xoc vs paret dreta
    if(pos.y < -10 ){ vel.y=+Math.abs(vel.y); pos.y=-10; } //xoc vs sostre
    if(pos.y > +10 ){ vel.y=-Math.abs(vel.y); pos.y= 10; } //xoc vs terra
    if(pos.z < -10 ){ vel.z=+Math.abs(vel.z); pos.z=-10; } //xoc vs pantalla
    if(pos.z > +10 ){ vel.z=-Math.abs(vel.z); pos.z= 10; } //xoc vs fons
  }

  //update tot
  update(){ //->Void
    if(play){
      this.update_forces();
      this.update_acceleracio();
      this.aplica_radiacio();
      this.update_velocitat();
      this.update_posicio();
      this.update_colisions();
    }
    this.dibuixa();
  }

  //camp elèctric (E) genera la partícula a un punt P
  //E = K·q/r^2*u
  camp_electric(P){ //-> Vector
    if(this.r==P){
      return new Vector(0,0,0);
    }

    let q   = this.carrega; //C
    let vec = new Vector(P.x-this.r.x, P.y-this.r.y, P.z-this.r.z); //Vector fins al punt P
    let r   = vec.length; //distància fins al punt P

    //evita singularitat (mateix punt) i camp dins la partícula
    if(r === 0 || r < this.radi) {
      return new Vector(0,0,0);
    }

    let E = K*q/(r*r); //escalar
    let uni = vec.normalitza(); //Vector unitari (direcció)
    return uni.multiplica(E);
  }

  //força de Lennard-Jones sobre la partícula actual deguda a la partícula p
  //U(r)=4ε[(σ/r)^12-(σ/r)^6], F(r)=-dU/dr = 24ε/r [2(σ/r)^12-(σ/r)^6]
  //Força repulsiva a curta distància i atractiva a llarga; independent de la càrrega.
  força_lennard_jones(p){ //->Vector
    if(this==p) return new Vector(0,0,0);

    const vec = new Vector(this.r.x-p.r.x, this.r.y-p.r.y, this.r.z-p.r.z); //vector de p cap a this
    const r = vec.length; //distància entre partícules (m)
    if(r === 0) return new Vector(0,0,0);

    const σ = 2.411e-10;      //m (2.411 Å)
    const ε = 4.57e-3 * e;    //J (4.57 meV)
    const sr6  = Math.pow(σ/r, 6);
    const sr12 = sr6 * sr6;
    const Fr = 24 * ε / r * (2*sr12 - sr6); //N (positiu = repulsió)

    return vec.normalitza().multiplica(Fr);
  }

  //repulsió efectiva de Pauli (toy): evita que electrons idèntics col·lapsin al mateix estat
  força_pauli(p){ //->Vector
    if(this==p) return new Vector(0,0,0);
    if(!(this.constructor === Electro && p.constructor === Electro)) return new Vector(0,0,0);

    const k = (typeof parametres_simulacio !== 'undefined' && parametres_simulacio.pauli_k) ? parametres_simulacio.pauli_k : 0;
    if(!k) return new Vector(0,0,0);

    const vec = new Vector(this.r.x-p.r.x, this.r.y-p.r.y, this.r.z-p.r.z); //vector de p cap a this
    const r = vec.length;
    if(r === 0) return new Vector(0,0,0);

    const r0 = (typeof parametres_simulacio !== 'undefined' && parametres_simulacio.pauli_r0) ? parametres_simulacio.pauli_r0 : 5e-11;
    //repulsió de curt abast suau (decreix exponencialment)
    const Fr = k * Math.exp(-r / r0) / (r*r);
    return vec.normalitza().multiplica(Fr);
  }

  //camp magnètic (B) genera la partícula a un punt P
  //B = (μ0/4π)·q(v x u)/r^2
  camp_magnetic(P){ //->Vector
    if(this.r==P){
      return new Vector(0,0,0);
    }
    let q   = this.carrega; //C
    let vel = this.v; //velocitat partícula actual
    let vec = new Vector(P.x-this.r.x, P.y-this.r.y, P.z-this.r.z); //Vector fins al punt P
    let r   = vec.length; //distància fins al punt P
    if(r === 0) return new Vector(0,0,0);
    let uni = vec.normalitza(); //Vector
    let B   = vel.producte_vectorial(uni).multiplica( μ0/(4*π)*q/(r*r)); //Vector
    return B;
  }

  //força elèctrica rebuda de la partícula p
  //F = q·E
  força_electrica(p){ //->Vector
    if(this==p) return new Vector(0,0,0);
    const E = p.camp_electric(this.r); //camp elèctric que genera la partícula p
    return E.multiplica(this.carrega); //força (Vector)
  }

  //força magnètica rebuda de la partícula p
  //F = q·(v x B)
  força_magnetica(p){ //->Vector
    if(this==p) return new Vector(0,0,0);
    let B   = p.camp_magnetic(this.r); //camp magnètic que genera la partícula p
    let vel = this.v; //velocitat (vector)
    let F   = vel.producte_vectorial(B).multiplica(this.carrega); //força (Vector)
    return F;
  }

  //calcula quina força rep de la gravetat
  força_gravetat(){ //->Vector
    //l'eix y a la pantalla va de dalt a baix, per tant g és positiu
    return new Vector(0,this.massa*g,0);
  }

  //energia cinètica
  //E = (m·v^2)/2
  get energia_cinetica(){
    let m = this.massa;
    let v = this.v.length; //velocitat
    return m*(v*v)/2;
  }

  //canvi energia cinètica => canvi velocitat
  set energia_cinetica(nou_valor){
    let Ec = nou_valor; //energia cinètica (J)
    let m  = this.massa; //massa (kg)
    if(!m || Ec <= 0){
      this.v.x = 0;
      this.v.y = 0;
      this.v.z = 0;
      return;
    }

    //velocitat inicial i final
    let v0 = this.v.length; //magnitud
    let v1 = Math.sqrt(2*Ec/m); //magnitud

    //modifica vector velocitat
    let vel = this.v;
    if(v0 === 0){
      //sense direcció prèvia: assigna direcció arbitrària
      vel.x = v1;
      vel.y = 0;
      vel.z = 0;
      return;
    }

    let rao = v1/v0;
    vel.x *= rao;
    vel.y *= rao;
    vel.z *= rao;
  }

  //energia potencial deguda a la resta de partícules
  //Ep = V*q
  get energia_potencial_electrica(){
    let V = K * particules.map(P=>{
      let vec = new Vector(P.x-this.r.x, P.y-this.r.y, P.z-this.r.z); //Vector fins al punt P
      let r   = vec.length; //distància fins al punt P
      if(r==0) return 0;
      let q   = P.carrega;
      return q/r;
    }).sum();
    let q = this.carrega;
    let Ep = V*q;
    return Ep;
  }

  //energia deguda a la massa
  //E=m·c^2
  /*
  get energia_massa(){
    let m = this.massa;
    return m*c*c;
  }
  */

  //longitud d'ona de l'ona associada al moviment de la partícula
  /*
  get longitud_ona(){
    let m = this.massa;
    return h/(m*c);
  }
  */

  //dibuixa partícula al canvas
  dibuixa(){
    let x = this.r.x;
    let y = this.r.y;
    let z = this.r.z;
    let R = this.radi;

    //calcula punt canvas posició partícula
    let punt_canvas = calcula_punt_canvas(x,y,z);
    let X = punt_canvas[0];
    let Y = punt_canvas[1];

    //un punt a la superficie de l'esfera
    let punt_superficie = calcula_punt_canvas(x+R,y,z);
    let XR = punt_superficie[0];
    let YR = punt_superficie[1];
    let llargada_radi = Math.sqrt(Math.pow(XR-X,2) + Math.pow(YR-Y,2));

    //centre partícula
    //TODO com determinar llargada radi al canvas?
    ctx.beginPath()
    ctx.fillStyle=this.color;
    ctx.arc(X,Y,llargada_radi,0,2*Math.PI);
    ctx.fill();
    ctx.closePath()

    //indicador visual de radiació (Larmor): anells quan una càrrega accelera
    if(typeof parametres_simulacio !== 'undefined' && parametres_simulacio.radiation && this.carrega !== 0){
      const a2 = this.a.x*this.a.x + this.a.y*this.a.y + this.a.z*this.a.z;
      if(a2 > 0){
        const a = Math.sqrt(a2);
        const intensity = Math.max(0.15, Math.min(1, 0.15 + Math.log10(1 + a) * 0.12));
        const baseR = Math.max(llargada_radi + 3, 5);
        for(let k=1; k<=3; k++){
          const rRing = baseR + k*4;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(255, 170, 0, ${intensity * (0.7 / k)})`;
          ctx.lineWidth = 1;
          ctx.arc(X, Y, rRing, 0, 2*Math.PI);
          ctx.stroke();
          ctx.closePath();
        }
      }
    }

    //superfície de la partícula TODO
    /*
    for(let i=0; i<360; i++){
      let dx = R-2*R*Math.random();
      let dy = R-2*R*Math.random();
      let dz = 0;//R-2*R*Math.random();
      ctx.fillRect(...calcula_punt_canvas(x+dx,y+dy,z+dz), 2, 2);
    }
    */

    /*textos sobre la partícula*/
    ctx.font='bold 10px Arial';
    ctx.fillStyle="blue";

    //text símbol
    let text=`${this.simbol}`;
    let m = ctx.measureText(text);
    ctx.fillText(text, X-m.width/2, Y-5);

    //text posició
    if(typeof showCoordinates === 'undefined' || showCoordinates){
      let decimals = 0;
      text=`(${x.toFixed(decimals)},${y.toFixed(decimals)},${z.toFixed(decimals)})`;
      m = ctx.measureText(text);
      ctx.fillText(text, X-m.width/2, Y+5);
    }

    //dibuixa vector velocitat
    /*
    let vel = this.v;
    ctx.beginPath();
    ctx.strokeStyle="green";
    ctx.moveTo(X,Y);
    ctx.lineTo(...calcula_punt_canvas(x+vel.x, y+vel.y, z+vel.z));
    ctx.stroke();
    ctx.closePath();
    */

    //dibuixa vector posició
    /*
    ctx.beginPath();
    ctx.strokeStyle='green';
    ctx.moveTo(...calcula_punt_canvas(0,0,0));
    ctx.lineTo(X,Y);
    ctx.stroke();
    ctx.closePath();
    */
  }
}

//array global totes les partícules
let particules=[];
