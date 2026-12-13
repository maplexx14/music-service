import assert from 'node:assert/strict'
import test from 'node:test'
import { getPlaylistCoverImages } from '../src/utils/playlistCover.js'

test('getPlaylistCoverImages prefers explicit cover_url over track covers', () => {
  assert.deepEqual(
    getPlaylistCoverImages({
      cover_url: '/cover_files/custom.jpg',
      cover_urls: ['/cover_files/1.jpg', '/cover_files/2.jpg'],
    }),
    ['/cover_files/custom.jpg'],
  )
})

test('getPlaylistCoverImages deduplicates and caps cover_urls at 4', () => {
  assert.deepEqual(
    getPlaylistCoverImages({
      cover_urls: [
        '/cover_files/1.jpg',
        '/cover_files/1.jpg',
        '/cover_files/2.jpg',
        '',
        null,
        '/cover_files/3.jpg',
        '/cover_files/4.jpg',
        '/cover_files/5.jpg',
      ],
    }),
    [
      '/cover_files/1.jpg',
      '/cover_files/2.jpg',
      '/cover_files/3.jpg',
      '/cover_files/4.jpg',
    ],
  )
})

test('getPlaylistCoverImages falls back to tracks and returns empty array when none exist', () => {
  assert.deepEqual(
    getPlaylistCoverImages({
      tracks: [
        { cover_url: '/cover_files/a.jpg' },
        { cover_url: '/cover_files/a.jpg' },
        { cover_url: '/cover_files/b.jpg' },
      ],
    }),
    ['/cover_files/a.jpg', '/cover_files/b.jpg'],
  )
  assert.deepEqual(getPlaylistCoverImages({}), [])
  assert.deepEqual(getPlaylistCoverImages(null), [])
})
