import com.android.apksig.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;
import java.io.*;
public class Sign {
  public static void main(String[] a)throws Exception{
    KeyStore ks=KeyStore.getInstance("PKCS12");
    char[] pass=System.getenv("SANJAYA_SIGN_PASS").toCharArray();
    try(FileInputStream in=new FileInputStream(a[0])){ks.load(in,pass);}
    X509Certificate cert=(X509Certificate)ks.getCertificate("mobile");
    ApkSigner.SignerConfig config=new ApkSigner.SignerConfig.Builder("mobile",
        (PrivateKey)ks.getKey("mobile",pass),Collections.singletonList(cert)).build();
    File file=new File(a[2]);
    new ApkSigner.Builder(Collections.singletonList(config)).setInputApk(new File(a[1]))
        .setOutputApk(file).setMinSdkVersion(26).setV1SigningEnabled(false)
        .setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
    ApkVerifier.Result r=new ApkVerifier.Builder(file).build().verify();
    if(!r.isVerified()||!r.getSignerCertificates().contains(cert)||!r.isVerifiedUsingV2Scheme()||!r.isVerifiedUsingV3Scheme())
      throw new IOException(r.getErrors().toString());
    System.out.println("Verified APK v2 and v3 with local signing certificate.");
  }
}
