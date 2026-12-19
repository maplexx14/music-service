package lat.boltmusic.app

import android.Manifest
import android.app.Activity
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.android.controller.ActivityController
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [29, 35])
class UpdateNotifierTest {
    private lateinit var controller: ActivityController<Activity>
    private lateinit var activity: Activity
    private lateinit var manager: NotificationManager

    @Before
    fun setUp() {
        controller = Robolectric.buildActivity(Activity::class.java).setup()
        activity = controller.get()
        activity.getSharedPreferences("bolt", Context.MODE_PRIVATE).edit().clear().commit()
        shadowOf(activity).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        manager = activity.getSystemService(NotificationManager::class.java)
    }

    @After
    fun tearDown() {
        controller.pause().stop().destroy()
    }

    @Test
    fun notificationIsPostedOncePerVersionAndOpensUpdater() {
        UpdateNotifier.notifyIfAvailable(activity, UpdateInfo(99, "9.9", "Что нового"))
        val posted = shadowOf(manager).getNotification(2)
        assertNotNull(posted)
        val title = posted.extras.getCharSequence(Notification.EXTRA_TITLE).toString()
        val text = posted.extras.getCharSequence(Notification.EXTRA_TEXT).toString()
        assertTrue(title.contains("новая версия"))
        assertTrue(text.contains("9.9"))
        val intent = shadowOf(posted.contentIntent).savedIntent
        assertEquals(MainActivity::class.java.name, intent.component?.className)
        assertTrue(intent.getBooleanExtra(UpdateNotifier.EXTRA_SHOW_UPDATE, false))

        // Повторная проверка той же версии не беспокоит новым уведомлением.
        UpdateNotifier.cancel(activity)
        UpdateNotifier.notifyIfAvailable(activity, UpdateInfo(99, "9.9", "Что нового"))
        assertNull(shadowOf(manager).getNotification(2))

        // Следующая версия снова показывает уведомление.
        UpdateNotifier.notifyIfAvailable(activity, UpdateInfo(100, "10.0", ""))
        assertNotNull(shadowOf(manager).getNotification(2))
    }

    @Test
    fun upToDateReleaseClearsOldNotification() {
        UpdateNotifier.notifyIfAvailable(activity, UpdateInfo(99, "9.9", ""))
        assertNotNull(shadowOf(manager).getNotification(2))

        UpdateNotifier.notifyIfAvailable(
            activity,
            UpdateInfo(BuildConfig.VERSION_CODE, BuildConfig.VERSION_NAME, ""),
        )
        assertNull(shadowOf(manager).getNotification(2))
    }
}
