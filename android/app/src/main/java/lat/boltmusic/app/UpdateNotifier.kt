package lat.boltmusic.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

internal object UpdateNotifier {
    const val EXTRA_SHOW_UPDATE = "lat.boltmusic.app.SHOW_UPDATE"

    private const val CHANNEL_ID = "updates"
    private const val NOTIFICATION_ID = 2
    private const val PREF_NOTIFIED_VERSION = "update_notified_version"

    /** Показывает уведомление о новой версии один раз на versionCode. */
    @SuppressLint("MissingPermission")
    fun notifyIfAvailable(context: Context, info: UpdateInfo) {
        if (info.versionCode <= BuildConfig.VERSION_CODE) {
            cancel(context)
            return
        }
        val prefs = context.getSharedPreferences("bolt", Context.MODE_PRIVATE)
        if (prefs.getInt(PREF_NOTIFIED_VERSION, 0) >= info.versionCode) return
        if (!notificationsAllowed(context)) return

        ensureChannel(context)
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_SHOW_UPDATE, true)
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            NOTIFICATION_ID,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val text = context.getString(R.string.update_notification_text, info.versionName)
        val expanded = buildString {
            append(text)
            if (info.notes.isNotBlank()) append('\n').append(info.notes)
        }
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(ContextCompat.getColor(context, R.color.notification_accent))
            .setContentTitle(context.getString(R.string.update_notification_title))
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(expanded))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .build()
        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
        prefs.edit().putInt(PREF_NOTIFIED_VERSION, info.versionCode).apply()
    }

    fun cancel(context: Context) {
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }

    private fun notificationsAllowed(context: Context): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return false
        }
        return NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    private fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        if (manager.getNotificationChannel(CHANNEL_ID) != null) return
        val channel = NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.channel_updates),
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply {
            description = context.getString(R.string.channel_updates_description)
        }
        manager.createNotificationChannel(channel)
    }
}
