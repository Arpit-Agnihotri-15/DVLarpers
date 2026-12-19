package app.dvlarpers.sanjaya;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.*;
public final class MainActivity extends Activity {
  private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
  public void onCreate(Bundle state){
    super.onCreate(state);
    boolean hi="hi".equals(java.util.Locale.getDefault().getLanguage());
    ScrollView scroll=new ScrollView(this);
    LinearLayout list=new LinearLayout(this);
    list.setOrientation(LinearLayout.VERTICAL);
    list.setPadding(dp(24),dp(56),dp(24),dp(60));
    list.setBackgroundColor(0xfffaf9f2);
    TextView title=new TextView(this);
    title.setText("Sanjaya");title.setTextSize(34);title.setTextColor(0xff10483b);
    list.addView(title);
    TextView info=new TextView(this);
    info.setText(hi?"ब्राउज़र में खोलें। इंटरनेट ज़रूरी है। केवल अंदर अभ्यास करें। SOS एक डेमो है।":"Choose a tool to open in your browser. Internet required. Indoor practice only. SOS is simulated.");
    info.setTextColor(0xff123e34);info.setTextSize(18);list.addView(info);
    String[][] pages={{"home","Open Sanjaya","संजय खोलें"},{"live","Live detection","लाइव पहचान"},{"scene","Describe surroundings","आसपास का वर्णन"},{"text","Read text and PDFs","पाठ और PDF पढ़ें"},{"voice","Ask Sanjaya","संजय से पूछें"},{"tools","Pocket tools","उपकरण"},{"settings","Settings","सेटिंग्स"}};
    for(String[] page:pages){
      Button b=new Button(this);b.setText(page[hi?2:1]);b.setAllCaps(false);
      b.setTextSize(19);b.setMinHeight(dp(68));b.setTextColor(0xffffffff);
      b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xff10483b));
      b.setOnClickListener(v->{
        Intent i=new Intent(Intent.ACTION_VIEW,Uri.parse("https://sanjaya-dvlarpers.vercel.app/#"+page[0]));
        Bundle extras=new Bundle();extras.putBinder("android.support.customtabs.extra.SESSION",null);
        i.putExtras(extras);
        try{startActivity(i);}catch(android.content.ActivityNotFoundException e){Toast.makeText(this,hi?"ब्राउज़र आवश्यक है":"A browser is required",Toast.LENGTH_LONG).show();}
      });
      list.addView(b);
    }
    scroll.addView(list);setContentView(scroll);
  }
}
