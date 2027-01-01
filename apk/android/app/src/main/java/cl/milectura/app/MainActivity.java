package cl.milectura.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MiLecturaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
