package com.project.unigrade;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.uimanager.ViewManager;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;

public final class CsvDownloadsPackage implements ReactPackage {
  public static void addTo(List<ReactPackage> packages) {
    packages.add(new CsvDownloadsPackage());
  }

  @Override
  public List<NativeModule> createNativeModules(ReactApplicationContext context) {
    return Collections.singletonList(new CsvDownloadsModule(context));
  }

  @Override
  public List<ViewManager> createViewManagers(ReactApplicationContext context) {
    return Collections.emptyList();
  }

  public static final class CsvDownloadsModule extends ReactContextBaseJavaModule {
    CsvDownloadsModule(ReactApplicationContext context) {
      super(context);
    }

    @Override
    public String getName() {
      return "UniGradeCsvDownloads";
    }

    @ReactMethod
    public void save(String csv, Promise promise) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
        promise.reject("CSV_UNSUPPORTED", "Direct downloads require Android 10 or later.");
        return;
      }
      ContentResolver resolver = getReactApplicationContext().getContentResolver();
      ContentValues values = new ContentValues();
      values.put(MediaStore.MediaColumns.DISPLAY_NAME, "unigrade-diem.csv");
      values.put(MediaStore.MediaColumns.MIME_TYPE, "text/csv");
      values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
      values.put(MediaStore.MediaColumns.IS_PENDING, 1);
      Uri destination = null;
      try {
        destination = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        if (destination == null) throw new IOException("Could not create CSV in Downloads.");
        try (OutputStream output = resolver.openOutputStream(destination)) {
          if (output == null) throw new IOException("Could not open CSV for writing.");
          output.write(csv.getBytes(StandardCharsets.UTF_8));
        }
        String filename = "unigrade-diem.csv";
        try (Cursor cursor = resolver.query(destination, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null)) {
          if (cursor != null && cursor.moveToFirst()) filename = cursor.getString(0);
        }
        ContentValues complete = new ContentValues();
        complete.put(MediaStore.MediaColumns.IS_PENDING, 0);
        if (resolver.update(destination, complete, null, null) == 0) {
          throw new IOException("Could not publish CSV in Downloads.");
        }
        promise.resolve(filename);
      } catch (Exception error) {
        if (destination != null) {
          try {
            resolver.delete(destination, null, null);
          } catch (Exception cleanupError) {
            error.addSuppressed(cleanupError);
          }
        }
        promise.reject("CSV_WRITE_FAILED", error);
      }
    }
  }
}
