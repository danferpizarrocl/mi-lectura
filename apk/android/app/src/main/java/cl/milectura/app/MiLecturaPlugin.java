package cl.milectura.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Lo que la app web no puede hacer sola: dejar la copia en Descargas y abrir los ajustes. */
@CapacitorPlugin(name = "MiLectura")
public class MiLecturaPlugin extends Plugin {

    @PluginMethod
    public void guardar(PluginCall call) {
        String nombre = call.getString("nombre");
        String texto = call.getString("texto");
        if (nombre == null || texto == null) {
            call.reject("Faltan datos");
            return;
        }
        ContentResolver cr = getContext().getContentResolver();
        Uri uri = null;
        try {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, nombre);
            v.put(MediaStore.Downloads.MIME_TYPE, "text/plain");
            v.put(MediaStore.Downloads.IS_PENDING, 1);
            uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            try (OutputStream o = cr.openOutputStream(uri)) {
                o.write(texto.getBytes(StandardCharsets.UTF_8));
            }
            ContentValues listo = new ContentValues();
            listo.put(MediaStore.Downloads.IS_PENDING, 0);
            cr.update(uri, listo, null, null);
            call.resolve();
        } catch (Exception e) {
            if (uri != null) cr.delete(uri, null, null);
            call.reject("No se pudo guardar", e);
        }
    }

    @PluginMethod
    public void ajustes(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        getActivity().startActivity(i);
        call.resolve();
    }
}
