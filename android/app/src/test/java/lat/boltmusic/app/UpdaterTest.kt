package lat.boltmusic.app

import org.junit.Assert.assertEquals
import org.junit.Test

class UpdaterTest {
    @Test
    fun oldPublishedApkIsNotReportedAsAlreadyInstalled() {
        assertEquals(
            UpdateFileState.STALE,
            classifyUpdateFile(downloadedVersion = 9, advertisedVersion = 11, installedVersion = 9),
        )
    }

    @Test
    fun downloadedApkMustBeNewerThanInstalledVersion() {
        assertEquals(
            UpdateFileState.ALREADY_INSTALLED,
            classifyUpdateFile(downloadedVersion = 11, advertisedVersion = 11, installedVersion = 11),
        )
        assertEquals(
            UpdateFileState.READY,
            classifyUpdateFile(downloadedVersion = 11, advertisedVersion = 11, installedVersion = 9),
        )
    }

    @Test
    fun unreadableOrForeignApkIsRejected() {
        assertEquals(
            UpdateFileState.INVALID,
            classifyUpdateFile(downloadedVersion = null, advertisedVersion = 11, installedVersion = 9),
        )
    }
}
