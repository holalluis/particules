canvas.onclick=function(){
  canvas.requestPointerLock();
};

//hook pointer lock state change event
document.addEventListener('pointerlockchange',function(){
  if(document.pointerLockElement==canvas){
    console.log('The pointer lock status is now locked');
    document.addEventListener("mousemove", update_mouse, false);
  }else{
    console.log('The pointer lock status is now unlocked');
    document.removeEventListener("mousemove", update_mouse, false);
  }
},false);

function update_mouse(e) {
  let x = e.movementX;
  let y = e.movementY;
  camera.u3[0] += 0.0005*x;
  camera.u3[1] -= 0.0005*y;

  //normalitza u3 per evitar deriva
  let lenU3 = Math.hypot(camera.u3[0], camera.u3[1], camera.u3[2]);
  if(lenU3){
    camera.u3[0] /= lenU3;
    camera.u3[1] /= lenU3;
    camera.u3[2] /= lenU3;
  }

  //reconstrueix base ortonormal (u1 = u2 x u3, u2 = u3 x u1)
  let u2 = camera.u2;
  let u3 = camera.u3;
  let u1 = [
    u2[1]*u3[2] - u2[2]*u3[1],
    u2[2]*u3[0] - u2[0]*u3[2],
    u2[0]*u3[1] - u2[1]*u3[0],
  ];
  let lenU1 = Math.hypot(u1[0], u1[1], u1[2]);
  if(lenU1){
    u1[0] /= lenU1; u1[1] /= lenU1; u1[2] /= lenU1;
    camera.u1 = u1;
    camera.u2 = [
      u3[1]*u1[2] - u3[2]*u1[1],
      u3[2]*u1[0] - u3[0]*u1[2],
      u3[0]*u1[1] - u3[1]*u1[0],
    ];
  }

  update_controls_camera();
  update_matrius();
}
