export const ALLOWED_MIRROR_BUTTONS=['A','B','LEFT','RIGHT','UP','DOWN'];
export function neutralPad(){return {buttons:[],axes:[0,0,0,0],touch:{down:false,x:0,y:0}};}
export function validateMirror(v,lastSeq){
 if(!v||typeof v!=='object')return false;
 if(!Number.isSafeInteger(v.seq)||v.seq<0||v.seq<=lastSeq)return false;
 if(!Array.isArray(v.buttons)||v.buttons.length>ALLOWED_MIRROR_BUTTONS.length)return false;
 if(v.buttons.some(b=>!ALLOWED_MIRROR_BUTTONS.includes(b)))return false;
 if(!Array.isArray(v.axes)||v.axes.length!==4)return false;
 if(v.axes.some(x=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>1))return false;
 if(!v.touch||typeof v.touch.down!=='boolean')return false;
 if(![v.touch.x,v.touch.y].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1))return false;
 return true;
}
