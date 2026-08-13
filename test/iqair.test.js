require('coffeescript/register')
process.env.IQAIR_API_KEY = 'test-key'

const test = require('./helpers/ava')
const Helper = require('hubot-test-helper')
const nock = require('nock')

const helper = new Helper('../scripts/iqair.js')
const sleep = m => new Promise(resolve => setTimeout(resolve, m))

test.beforeEach(t => {
  t.context.room = helper.createRoom({ httpd: false })
})

test.afterEach(t => t.context.room.destroy())

test('iqair entrega el AQI de una ciudad soportada', async t => {
  nock('https://api.airvisual.com')
    .get('/v2/city')
    .query({
      city: 'santiago',
      state: 'santiago-metropolitan',
      country: 'chile',
      key: 'test-key'
    })
    .reply(200, {
      status: 'success',
      data: {
        current: {
          pollution: {
            aqius: 42
          }
        }
      }
    })

  t.context.room.user.say('user', 'hubot iqair santiago')
  await sleep(500)

  t.deepEqual(t.context.room.messages[1], [
    'hubot',
    'La calidad del aire en Santiago es 42, lo que califica como BUENO'
  ])
})

test('iqair informa el error de la API sin intentar leer pollution', async t => {
  nock('https://api.airvisual.com')
    .get('/v2/city')
    .query({
      city: 'santiago',
      state: 'santiago-metropolitan',
      country: 'chile',
      key: 'test-key'
    })
    .reply(200, {
      status: 'fail',
      data: {
        message: 'Call limit reached'
      }
    })

  t.context.room.user.say('user', 'hubot iqair santiago')
  await sleep(500)

  t.deepEqual(t.context.room.messages[0], ['user', 'hubot iqair santiago'])
  t.deepEqual(t.context.room.messages[1], [
    'hubot',
    '@user no pude obtener la calidad del aire ahora.'
  ])
})

test('iqair maneja una respuesta JSON inválida', async t => {
  nock('https://api.airvisual.com')
    .get('/v2/city')
    .query(true)
    .reply(200, 'not-json')

  t.context.room.user.say('user', 'hubot iqair santiago')
  await sleep(500)

  t.deepEqual(t.context.room.messages[1], [
    'hubot',
    '@user no pude obtener la calidad del aire ahora.'
  ])
})

test('iqair maneja una respuesta vacía', async t => {
  nock('https://api.airvisual.com')
    .get('/v2/city')
    .query(true)
    .reply(200, '')

  t.context.room.user.say('user', 'hubot iqair santiago')
  await sleep(500)

  t.deepEqual(t.context.room.messages[1], [
    'hubot',
    '@user no pude obtener la calidad del aire ahora.'
  ])
})

test('iqair maneja un error de red', async t => {
  nock('https://api.airvisual.com')
    .get('/v2/city')
    .query(true)
    .replyWithError('network unavailable')

  t.context.room.user.say('user', 'hubot iqair santiago')
  await sleep(500)

  t.deepEqual(t.context.room.messages[1], [
    'hubot',
    '@user no pude obtener la calidad del aire ahora.'
  ])
})

test('iqair responde ayuda para una ciudad no soportada', async t => {
  t.context.room.user.say('user', 'hubot iqair chigualoco')
  await sleep(500)

  t.deepEqual(t.context.room.messages[1], [
    'hubot',
    '@user no tengo datos para chigualoco. Usa `hubot iqair help`.'
  ])
})
