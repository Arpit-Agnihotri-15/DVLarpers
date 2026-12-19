package app.dvlarpers.sanjaya;
import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.speech.tts.TextToSpeech;
import android.view.*;
import android.widget.*;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.camera.core.*;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import androidx.exifinterface.media.ExifInterface;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.*;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions;
import com.google.mlkit.vision.barcode.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;

public final class MainActivity extends ComponentActivity {
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private Detector detector;
    private TextRecognizer latin,dev;
    private BarcodeScanner scanner;
    private ProcessCameraProvider camera;
    private PreviewView preview;
    private TextToSpeech voice;
    private TextView output,timing;
    private LinearLayout list;
    private Button capture;
    private boolean hi,ready,active,auto;
    private volatile int generation;
    private int mode,requested=-1;
    private volatile boolean snap;
    private String previous="",spoken="";
    private long last, lastTiming;

    private String tr(String en,String hindi){return hi?hindi:en;}
    private int dp(int x){return Math.round(x*getResources().getDisplayMetrics().density);}
    private TextView text(String s,int size){
        TextView t=new TextView(this); t.setText(s); t.setTextSize(size);
        t.setTextColor(0xff123e34); t.setPadding(dp(6),dp(6),dp(6),dp(6));list.addView(t);return t;
    }
    private Button button(String title,Runnable action){
        Button b=new Button(this); b.setAllCaps(false);b.setText(title);b.setTextSize(18);
        b.setTextColor(Color.WHITE);b.setMinHeight(dp(62));
        b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xff10483b));
        b.setOnClickListener(v->{v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);action.run();});
        list.addView(b);return b;
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        hi=getPreferences(0).getBoolean("hi","hi".equals(Locale.getDefault().getLanguage()));
        auto=getPreferences(0).getBoolean("auto",true);
        voice=new TextToSpeech(this,status->runOnUiThread(()->ready=status==TextToSpeech.SUCCESS));
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            public void handleOnBackPressed(){if(active)home();else finish();}
        });
        home();
    }
    private void layout(){
        ScrollView root=new ScrollView(this); root.setFillViewport(true);
        root.setBackgroundColor(0xfffaf9f2);
        root.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
        list=new LinearLayout(this);list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(dp(16),dp(8),dp(16),dp(22));root.addView(list);setContentView(root);
    }
    private void stop(){
        generation++;snap=false;previous=spoken="";last=lastTiming=0;
        if(camera!=null)camera.unbindAll();
        if(voice!=null)voice.stop();
        if(preview!=null)preview.setVisibility(View.GONE);
        if(capture!=null)capture.setVisibility(View.GONE);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
    private void home(){
        stop();active=false;requested=-1;layout();
        text("Sanjaya",32).setTypeface(Typeface.DEFAULT_BOLD);
        text(tr("On this phone  ·  Works offline","इस फ़ोन पर  ·  ऑफ़लाइन"),17);
        text(tr("Indoor use only. Results can be wrong. Never use for navigation. SOS is simulated.","केवल अंदर अभ्यास करें। पहचान गलत हो सकती है। रास्ते के लिए उपयोग न करें। SOS डेमो है।"),16);
        for(int i=0;i<4;i++){final int m=i;button(title(m),()->screen(m));}
        button(hi?"English":"हिन्दी",()->{hi=!hi;getPreferences(0).edit().putBoolean("hi",hi).apply();home();});
        Switch audio=new Switch(this);audio.setChecked(auto);audio.setTextSize(18);audio.setMinHeight(dp(60));audio.setTextColor(0xff123e34);
        audio.setText(tr("Speak results","परिणाम बोलें"));audio.setOnCheckedChangeListener((b,x)->{auto=x;getPreferences(0).edit().putBoolean("auto",x).apply();});list.addView(audio);
        text(tr("More tools in your browser · Internet required","ब्राउज़र में और विकल्प · इंटरनेट ज़रूरी"),16);
        button(tr("Ask Sanjaya, PDFs and demo SOS","संजय से पूछें, PDF और SOS डेमो"),()->{
            try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://sanjaya-dvlarpers.vercel.app/")));}
            catch(ActivityNotFoundException e){Toast.makeText(this,tr("Browser unavailable","ब्राउज़र नहीं है"),Toast.LENGTH_LONG).show();}
        });
    }
    private String title(int m){
        return new String[]{tr("Live detection","लाइव पहचान"),tr("Describe a photo","फ़ोटो पहचानें"),tr("Read text","पाठ पढ़ें"),tr("Scan a code","कोड पढ़ें")}[m];
    }
    private void screen(int m){
        stop();mode=m;active=true;layout();
        button(tr("Back to home","मुख्य पृष्ठ"),this::home);
        text(title(m),24).setTypeface(Typeface.DEFAULT_BOLD);
        preview=new PreviewView(this);preview.setScaleType(PreviewView.ScaleType.FIT_CENTER);
        list.addView(preview,-1,dp(190));preview.setVisibility(View.GONE);
        capture=button("",()->{if(mode==0){stop();output.setText(tr("Camera stopped","कैमरा बंद"));}else{snap=true;capture.setEnabled(false);}});
        capture.setVisibility(View.GONE);
        timing=text("",14);timing.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        output=text(tr("Choose an input below.","नीचे विकल्प चुनें।"),20);
        output.setTextIsSelectable(true);
        button(tr("Start camera","कैमरा शुरू करें"),()->{
            if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)start();
            else {requested=mode;requestPermissions(new String[]{Manifest.permission.CAMERA},10);}
        });
        if(mode!=0){
            button(tr("Gallery","गैलरी"),()->{
                stop();
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),11);}
                catch(ActivityNotFoundException e){output.setText(tr("Gallery unavailable","गैलरी उपलब्ध नहीं"));}
            });
            button(tr("Try sample","नमूना आज़माएँ"),()->load(null));
        }
        button(tr("Repeat","दोहराएँ"),()->speak(output.getText().toString()));
        button(tr("Stop speech","आवाज़ रोकें"),()->voice.stop());
        text(tr("Photos stay in memory. Codes never open automatically. Check important details against the original.","फ़ोटो सहेजी नहीं जाती। कोड अपने आप नहीं खुलते। विवरण मूल से मिलाएँ।"),16);
    }
    @Override public void onRequestPermissionsResult(int r,String[] p,int[] results){
        super.onRequestPermissionsResult(r,p,results);
        if(r==10&&active&&requested==mode){
            requested=-1;
            if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)start();
            else output.setText(tr("Camera denied. Try a photo instead.","कैमरे की अनुमति नहीं मिली। फ़ोटो चुनें।"));
        }
    }
    @Override protected void onActivityResult(int r,int status,Intent data){
        super.onActivityResult(r,status,data);
        if(active&&r==11&&status==RESULT_OK&&data!=null&&data.getData()!=null&&"content".equals(data.getData().getScheme()))load(data.getData());
    }
    private void speak(String s){
        if(!ready||s.isEmpty())return;
        Locale locale=s.matches("(?s).*[\\u0900-\\u097F].*")?new Locale("hi","IN"):Locale.ENGLISH;
        if(voice.setLanguage(locale)<0){timing.setText(tr("Install a matching speech voice","सही आवाज़ इंस्टॉल करें"));return;}
        voice.stop();
        for(int offset=0;offset<s.length();offset+=3000)
            voice.speak(s.substring(offset,Math.min(offset+3000,s.length())),TextToSpeech.QUEUE_ADD,null,"read-"+offset);
    }
    private Bitmap rotate(Bitmap b,int angle){
        if(angle==0)return b;
        Matrix m=new Matrix();m.postRotate(angle);
        Bitmap out=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),m,true);
        if(out!=b)b.recycle();return out;
    }
    private void load(Uri uri){
        stop();int id=generation,m=mode;boolean hindi=hi;
        output.setText(tr("Analyzing…","जाँच जारी है…"));
        worker.execute(()->{
            try{
                Bitmap b;
                if(uri==null){
                    try(InputStream in=getAssets().open(m==1?"scene.jpg":m==2?"label.png":"code.png")){b=BitmapFactory.decodeStream(in);}
                }else{
                    BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;
                    try(InputStream in=getContentResolver().openInputStream(uri)){BitmapFactory.decodeStream(in,null,o);}
                    if(o.outWidth<1||o.outHeight<1)throw new IOException();
                    o.inSampleSize=1;while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>2400)o.inSampleSize*=2;
                    o.inJustDecodeBounds=false;
                    int angle=0;
                    try(InputStream in=getContentResolver().openInputStream(uri)){angle=new ExifInterface(in).getRotationDegrees();}catch(IOException ignored){}
                    try(InputStream in=getContentResolver().openInputStream(uri)){b=rotate(BitmapFactory.decodeStream(in,null,o),angle);}
                }
                analyze(b,id,m,hindi);
            }catch(Exception e){fail(id);}
        });
    }
    private void fail(int id){
        runOnUiThread(()->{if(id==generation){stop();output.setText(tr("Could not analyze. Try another photo or check camera access.","जाँच विफल। दूसरी फ़ोटो या कैमरे की अनुमति जाँचें।"));}});
    }
    private void start(){
        stop();int id=generation,m=mode;boolean hindi=hi;
        output.setText(tr("Starting camera…","कैमरा शुरू हो रहा है…"));
        var future=ProcessCameraProvider.getInstance(this);
        future.addListener(()->{
            if(id!=generation)return;
            try{
                camera=future.get();
                Preview p=new Preview.Builder().build();p.setSurfaceProvider(preview.getSurfaceProvider());
                ImageAnalysis analyzer=new ImageAnalysis.Builder().setTargetResolution(m<2?new android.util.Size(640,480):new android.util.Size(1280,960)).setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build();
                analyzer.setAnalyzer(worker,frame->{
                    Bitmap image=null;
                    try{
                        if(id!=generation||(m!=0&&!snap))return;
                        snap=false;
                        image=rotate(frame.toBitmap(),frame.getImageInfo().getRotationDegrees());
                    }catch(Exception e){fail(id);}finally{frame.close();}
                    if(image!=null)analyze(image,id,m,hindi);
                });
                preview.setVisibility(View.VISIBLE);
                camera.bindToLifecycle(this,CameraSelector.DEFAULT_BACK_CAMERA,p,analyzer);
                capture.setText(m==0?tr("Stop camera","कैमरा बंद करें"):tr("Capture","फ़ोटो लें"));
                capture.setEnabled(true);capture.setVisibility(View.VISIBLE);
                output.setText(tr("Hold steady in good light.","अच्छी रोशनी में स्थिर रखें।"));
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }catch(Exception e){fail(id);}
        },ContextCompat.getMainExecutor(this));
    }
    private void analyze(Bitmap b,int id,int m,boolean hindi){
        long begin=SystemClock.elapsedRealtime();
        try{
            if(id!=generation)return;
            String result="";
            if(m<2){
                if(detector==null)detector=new Detector(getAssets());
                result=detector.scan(b,hindi);
            }else{
                InputImage img=InputImage.fromBitmap(b,0);
                if(m==2){
                    if(latin==null)latin=TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                    if(hindi&&dev==null)dev=TextRecognition.getClient(new DevanagariTextRecognizerOptions.Builder().build());
                    result=Tasks.await((hindi?dev:latin).process(img)).getText();
                }else{
                    if(scanner==null)scanner=BarcodeScanning.getClient();
                    for(var code:Tasks.await(scanner.process(img)))if(code.getRawValue()!=null){result=code.getRawValue();break;}
                }
            }
            final String value=result.trim();
            long elapsed=SystemClock.elapsedRealtime()-begin;
            runOnUiThread(()->{
                if(id!=generation)return;
                // Avoid continuous layout and accessibility events from frame stats.
                if(m!=0||SystemClock.elapsedRealtime()-lastTiming>4000){
                    timing.setText(elapsed+" ms");
                    lastTiming=SystemClock.elapsedRealtime();
                }
                if(m==0){
                    if(!value.equals(previous)){
                        previous=value;
                        if(!value.isEmpty()&&last==0)output.setText(tr("Checking the view…","जाँच जारी है…"));
                        return;
                    }
                }else stop();
                String s=value.isEmpty()?tr("No confident result. Try closer or improve the light.","पहचान स्पष्ट नहीं। पास से या बेहतर रोशनी में कोशिश करें।"):value;
                if(!s.contentEquals(output.getText()))output.setText(s);
                long now=SystemClock.elapsedRealtime();
                if(m!=0||(!spoken.equals(s)&&now-last>2200&&!voice.isSpeaking())){
                    if(auto)speak(s);spoken=s;last=now;
                }
            });
        }catch(Exception e){fail(id);}finally{if(b!=null)b.recycle();}
    }
    @Override protected void onStop(){super.onStop();stop();if(active&&mode==0)output.setText(tr("Camera stopped","कैमरा बंद"));}
    @Override protected void onDestroy(){
        stop();voice.shutdown();
        worker.execute(()->{try{if(detector!=null)detector.close();if(latin!=null)latin.close();if(dev!=null)dev.close();if(scanner!=null)scanner.close();}catch(Exception ignored){}});
        worker.shutdown();super.onDestroy();
    }
}
