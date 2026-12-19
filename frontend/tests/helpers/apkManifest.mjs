import { inflateRawSync } from 'node:zlib'

const END_OF_CENTRAL_DIRECTORY = 0x06054b50
const CENTRAL_DIRECTORY_ENTRY = 0x02014b50
const LOCAL_FILE_HEADER = 0x04034b50
const XML_CHUNK = 0x0003
const STRING_POOL_CHUNK = 0x0001
const RESOURCE_MAP_CHUNK = 0x0180
const START_ELEMENT_CHUNK = 0x0102
const UTF8_FLAG = 0x100
const TYPE_STRING = 0x03
const VERSION_CODE_RESOURCE = 0x0101021b
const VERSION_NAME_RESOURCE = 0x0101021c

function findEndOfCentralDirectory(buffer) {
  const minimumOffset = Math.max(0, buffer.length - 0xffff - 22)
  for (let offset = buffer.length - 22; offset >= minimumOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === END_OF_CENTRAL_DIRECTORY) return offset
  }
  throw new Error('APK ZIP directory not found')
}

function readZipEntry(buffer, targetName) {
  const directoryEnd = findEndOfCentralDirectory(buffer)
  const entryCount = buffer.readUInt16LE(directoryEnd + 10)
  let offset = buffer.readUInt32LE(directoryEnd + 16)

  for (let index = 0; index < entryCount; index += 1) {
    if (buffer.readUInt32LE(offset) !== CENTRAL_DIRECTORY_ENTRY) throw new Error('Invalid APK ZIP directory')
    const compression = buffer.readUInt16LE(offset + 10)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localHeaderOffset = buffer.readUInt32LE(offset + 42)
    const entryName = buffer.toString('utf8', offset + 46, offset + 46 + nameLength)

    if (entryName === targetName) {
      if (buffer.readUInt32LE(localHeaderOffset) !== LOCAL_FILE_HEADER) throw new Error('Invalid APK ZIP entry')
      const localNameLength = buffer.readUInt16LE(localHeaderOffset + 26)
      const localExtraLength = buffer.readUInt16LE(localHeaderOffset + 28)
      const dataOffset = localHeaderOffset + 30 + localNameLength + localExtraLength
      const compressed = buffer.subarray(dataOffset, dataOffset + compressedSize)
      if (compression === 0) return compressed
      if (compression === 8) return inflateRawSync(compressed)
      throw new Error(`Unsupported APK compression method ${compression}`)
    }

    offset += 46 + nameLength + extraLength + commentLength
  }

  throw new Error(`APK entry not found: ${targetName}`)
}

function readUtf8Length(buffer, offset) {
  let length = buffer[offset]
  let next = offset + 1
  if (length & 0x80) {
    length = ((length & 0x7f) << 8) | buffer[next]
    next += 1
  }
  return [length, next]
}

function readUtf16Length(buffer, offset) {
  let length = buffer.readUInt16LE(offset)
  let next = offset + 2
  if (length & 0x8000) {
    length = ((length & 0x7fff) << 16) | buffer.readUInt16LE(next)
    next += 2
  }
  return [length, next]
}

function parseStringPool(buffer, chunkOffset, headerSize) {
  const stringCount = buffer.readUInt32LE(chunkOffset + 8)
  const flags = buffer.readUInt32LE(chunkOffset + 16)
  const stringsStart = buffer.readUInt32LE(chunkOffset + 20)
  const utf8 = (flags & UTF8_FLAG) !== 0
  const strings = []

  for (let index = 0; index < stringCount; index += 1) {
    const stringOffset = chunkOffset + stringsStart
      + buffer.readUInt32LE(chunkOffset + headerSize + index * 4)
    if (utf8) {
      let offset = stringOffset
      ;[, offset] = readUtf8Length(buffer, offset)
      let byteLength
      ;[byteLength, offset] = readUtf8Length(buffer, offset)
      strings.push(buffer.toString('utf8', offset, offset + byteLength))
    } else {
      let offset = stringOffset
      let length
      ;[length, offset] = readUtf16Length(buffer, offset)
      strings.push(buffer.toString('utf16le', offset, offset + length * 2))
    }
  }

  return strings
}

function parseManifestXml(buffer) {
  let strings = []
  let resourceIds = []
  let offset = 0

  while (offset + 8 <= buffer.length) {
    const chunkType = buffer.readUInt16LE(offset)
    const headerSize = buffer.readUInt16LE(offset + 2)
    const chunkSize = buffer.readUInt32LE(offset + 4)
    if (chunkSize < 8 || offset + chunkSize > buffer.length) throw new Error('Invalid AndroidManifest.xml chunk')

    if (chunkType === XML_CHUNK) {
      offset += headerSize
      continue
    } else if (chunkType === STRING_POOL_CHUNK) {
      strings = parseStringPool(buffer, offset, headerSize)
    } else if (chunkType === RESOURCE_MAP_CHUNK) {
      resourceIds = []
      for (let position = offset + headerSize; position < offset + chunkSize; position += 4) {
        resourceIds.push(buffer.readUInt32LE(position))
      }
    } else if (chunkType === START_ELEMENT_CHUNK) {
      const element = offset + headerSize
      const elementName = strings[buffer.readUInt32LE(element + 4)]
      if (elementName === 'manifest') {
        const attributesStart = element + buffer.readUInt16LE(element + 8)
        const attributeSize = buffer.readUInt16LE(element + 10)
        const attributeCount = buffer.readUInt16LE(element + 12)
        let versionCode = null
        let versionName = null

        for (let index = 0; index < attributeCount; index += 1) {
          const attribute = attributesStart + index * attributeSize
          const nameIndex = buffer.readUInt32LE(attribute + 4)
          const rawValue = buffer.readUInt32LE(attribute + 8)
          const dataType = buffer[attribute + 15]
          const data = buffer.readUInt32LE(attribute + 16)
          const resourceId = resourceIds[nameIndex]
          const attributeName = strings[nameIndex]

          if (resourceId === VERSION_CODE_RESOURCE || attributeName === 'versionCode') {
            versionCode = data
          } else if (resourceId === VERSION_NAME_RESOURCE || attributeName === 'versionName') {
            versionName = dataType === TYPE_STRING ? strings[data] : strings[rawValue] ?? String(data)
          }
        }

        return { versionCode, versionName }
      }
    }

    offset += chunkSize
  }

  throw new Error('AndroidManifest.xml does not contain a manifest element')
}

export function readApkManifestVersion(apkBuffer) {
  return parseManifestXml(readZipEntry(apkBuffer, 'AndroidManifest.xml'))
}
