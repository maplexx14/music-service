package lat.boltmusic.app

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

internal data class UpdateInfo(
    val versionCode: Int,
    val versionName: String,
    val notes: String,
)

internal fun fetchUpdateInfo(origin: String): UpdateInfo? {
    val url = URL("${origin.trimEnd('/')}/bolt-version.json?t=${System.currentTimeMillis()}")
    val connection = url.openConnection() as HttpURLConnection
    connection.connectTimeout = 10_000
    connection.readTimeout = 10_000
    connection.useCaches = false
    try {
        if (connection.responseCode != 200) return null
        val json = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        return UpdateInfo(
            versionCode = json.optInt("versionCode", 0),
            versionName = json.optString("versionName"),
            notes = json.optString("notes"),
        )
    } finally {
        connection.disconnect()
    }
}
