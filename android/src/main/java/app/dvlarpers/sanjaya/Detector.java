package app.dvlarpers.sanjaya;
import android.graphics.*;
import android.content.res.AssetManager;
import ai.onnxruntime.*;
import java.io.*;
import java.nio.FloatBuffer;
import java.util.*;

final class Detector implements AutoCloseable {
    private final OrtEnvironment env=OrtEnvironment.getEnvironment();
    private final OrtSession session;
    private final List<String[]> labels=new ArrayList<>();
    private static final int S=416, P=S*S;
    private final float[] input=new float[3*P];
    private final int[] pixels=new int[P];
    Detector(AssetManager assets) throws Exception {
        try(BufferedReader r=new BufferedReader(new InputStreamReader(assets.open("labels.txt"),"UTF-8"))){
            String s; while((s=r.readLine())!=null) labels.add(s.split("[|]"));
        }
        try(InputStream in=assets.open("nano.onnx"); OrtSession.SessionOptions opts=new OrtSession.SessionOptions()){
            byte[] bytes=new byte[in.available()];
            new DataInputStream(in).readFully(bytes);
            opts.setIntraOpNumThreads(2);
            session=env.createSession(bytes,opts);
        }
    }
    static class Box {
        int id; float score; RectF bounds;
        Box(int i,float s,RectF b){id=i;score=s;bounds=b;}
        boolean overlaps(Box b){
            RectF r=new RectF(bounds);
            if(!r.intersect(b.bounds))return false;
            float area=r.width()*r.height();
            return area/(bounds.width()*bounds.height()+b.bounds.width()*b.bounds.height()-area)>(id==b.id?.45:.78);
        }
    }
    String scan(Bitmap source,boolean hi) throws Exception {
        float scale=(float)S/Math.max(source.getWidth(),source.getHeight());
        int w=Math.max(1,Math.round(source.getWidth()*scale)), h=Math.max(1,Math.round(source.getHeight()*scale));
        Bitmap small=Bitmap.createScaledBitmap(source,w,h,true);
        small.getPixels(pixels,0,w,0,0,w,h);
        if(small!=source)small.recycle();
        Arrays.fill(input,114);
        for(int y=0;y<h;y++)for(int x=0;x<w;x++){
            int c=pixels[y*w+x],k=y*S+x;
            input[k]=c&255; input[k+P]=(c>>8)&255; input[k+2*P]=(c>>16)&255;
        }
        List<Box> boxes=new ArrayList<>();
        try(OnnxTensor t=OnnxTensor.createTensor(env,FloatBuffer.wrap(input),new long[]{1,3,S,S});
            OrtSession.Result res=session.run(Collections.singletonMap(session.getInputNames().iterator().next(),t))){
            FloatBuffer a=((OnnxTensor)res.get(0)).getFloatBuffer();
            int n=0;
            for(int stride:new int[]{8,16,32})for(int y=0;y<S/stride;y++)for(int x=0;x<S/stride;x++,n+=85){
                if(a.get(n+4)<.32)continue;
                int best=5;
                for(int j=6;j<85;j++)if(a.get(n+j)>a.get(n+best))best=j;
                float score=a.get(n+4)*a.get(n+best);
                if(score<.32)continue;
                float cx=(a.get(n)+x)*stride,cy=(a.get(n+1)+y)*stride;
                float dx=(float)Math.exp(a.get(n+2))*stride/2,dy=(float)Math.exp(a.get(n+3))*stride/2;
                RectF b=new RectF(Math.max(0,cx-dx),Math.max(0,cy-dy),Math.min(w,cx+dx),Math.min(h,cy+dy));
                if(b.width()>6&&b.height()>6)boxes.add(new Box(best-5,score,b));
            }
        }
        boxes.sort((a,b)->Float.compare(b.score,a.score));
        List<Box> keep=new ArrayList<>();
        List<String> words=new ArrayList<>();
        outer: for(Box b:boxes){
            for(Box k:keep)if(b.overlaps(k))continue outer;
            keep.add(b);
            float x=b.bounds.centerX()/w;
            words.add(labels.get(b.id)[hi?1:0]+" · "+(x<.34?(hi?"बाएँ":"left"):x>.66?(hi?"दाएँ":"right"):(hi?"बीच":"center")));
            if(keep.size()==5)break;
        }
        return String.join(", ",words);
    }
    public void close() throws OrtException {session.close();}
}
