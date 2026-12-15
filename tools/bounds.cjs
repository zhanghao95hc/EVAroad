// Report visible bounds within each source sheet cell for foot / portrait registration.
const sharp=require('sharp');
async function report(name,xs,ys){
  const {data,info:{width:w,height:h}}=await sharp('assets/'+name+'.png').raw().toBuffer({resolveWithObject:true});
  console.log(name,w,h);
  for(let r=1;r<ys.length;r++)for(let c=1;c<xs.length;c++){
    let x1=w,y1=h,x2=0,y2=0;
    for(let y=Math.floor(h*ys[r-1]);y<h*ys[r];y++)for(let x=Math.floor(w*xs[c-1]);x<w*xs[c];x++){
      if(data[(y*w+x)*4+3]<130)continue;
      x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);
    }
    console.log([x1,y1,x2-x1+1,y2-y1+1]);
  }
}
report('walk',[0,.25,.5,.75,1],[0,.49,1]);
report('crew',[0,.325,.677,1],[0,1]);
report('foe',[0,.71,1],[0,1]);
if(require('fs').existsSync('assets/titan.png'))report('titan',[0,1],[0,1]);
