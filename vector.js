/*
  classe
  Vector en R3 (3 dimensions)
*/
class Vector{
  constructor(x,y,z){
    this.x=x||0;
    this.y=y||0;
    this.z=z||0;
  }

  //llargada del vector (magnitud, mòdul)
  get length(){ //->number
    let x=this.x;
    let y=this.y;
    let z=this.z;
    return Math.sqrt(x*x+y*y+z*z);
  }

  //genera un vector de llargada 1 (vector unitari, norma, normalitzat)
  normalitza(){ //->Vector
    let length = this.length;
    if(length === 0){
      return new Vector(0,0,0);
    }
    let x = this.x/length;
    let y = this.y/length;
    let z = this.z/length;
    return new Vector(x,y,z);
  }

  //retorna un escalar a partir de 2 vectors
  //si és 0, els vectors són perpendiculars
  producte_escalar(vector){ //->number
    let x = this.x*vector.x;
    let y = this.y*vector.y;
    let z = this.z*vector.z;
    return x+y+z;
  }

  //allarga o escurça un vector (si escalar>1 o bé <1)
  multiplica(escalar){ //->vector
    let x = this.x*escalar;
    let y = this.y*escalar;
    let z = this.z*escalar;
    return new Vector(x,y,z);
  }

  //retorna un vector a partir de 2 vectors
  producte_vectorial(vector){ //->Vector
    let x = this.y*vector.z - this.z*vector.y;
    let y = this.z*vector.x - this.x*vector.z;
    let z = this.x*vector.y - this.y*vector.x;
    return new Vector(x,y,z);
  }

  //calcula l'angle entre 2 vectors
  angle(vec){ //->number
    let denom = this.length * vec.length;
    if(denom === 0) return 0;
    let cos = (this.x*vec.x + this.y*vec.y + this.z*vec.z) / denom;
    //evita errors de coma flotant fora del rang [-1, 1]
    cos = Math.max(-1, Math.min(1, cos));
    return Math.acos(cos);
  }
}
