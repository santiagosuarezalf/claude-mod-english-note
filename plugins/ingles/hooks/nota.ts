import type { Nota } from '../types'

/** Tope de lo que se le manda al modelo: un mensaje muy largo se corta (y gasta menos). */
export const MAX_ENTRADA = 2000

/** Las instrucciones del modelo: las mismas reglas que tenía la English note al final de cada respuesta. */
export const SISTEMA = [
  'You help a Spanish-speaking student (Colombian, English level B1) improve their English.',
  'You receive one message they typed to a coding assistant. Reply with two fields:',
  '',
  '- "english": if the message is mainly in Spanish, a natural English translation of the whole message.',
  '  If it is mainly in English, the corrected version, or exactly "✓ Looks good!" if it has no errors.',
  '  Keep it under 600 characters: translate the whole message when it fits; only a very long one is condensed',
  '  without losing the meaning.',
  '- "tip": one specific grammar or vocabulary tip based on what they wrote, in English, under 200',
  '  characters. Quote the Spanish (or wrong English) expression and give the natural English one.',
  '',
  'Ignore file paths, code, URLs and placeholders like [Image #3]. No markdown.',
].join('\n')

/**
 * La forma de la respuesta: el engine se la pasa al modelo como JSON schema, así que la nota siempre
 * llega con sus dos campos (antes se pedía «solo JSON» en el texto y a veces venía con texto alrededor).
 */
export const ESQUEMA = {
  type: 'object',
  properties: {
    english: { type: 'string', description: 'Translation or corrected version, or "✓ Looks good!"' },
    tip: { type: 'string', description: 'One grammar or vocabulary tip, under 200 characters' },
  },
  required: ['english', 'tip'],
  additionalProperties: false,
}

/**
 * El texto que vale la pena corregir, o null si no hay nada: sin los marcadores de imágenes pegadas
 * y recortado a MAX_ENTRADA.
 */
export function textoACorregir (texto: string): string | null {
  const limpio = texto.replace(/\[Image #\d+\]/g, ' ').replace(/\s+/g, ' ').trim()
  if (limpio.length < 2) return null
  return limpio.length > MAX_ENTRADA ? `${limpio.slice(0, MAX_ENTRADA)}…` : limpio
}

/** Saca la nota de la respuesta del modelo (JSON por el schema; tolera igual texto alrededor, por si un modelo lo ignora). */
export function leerNota (respuesta: string): Nota | null {
  const inicio = respuesta.indexOf('{')
  const fin = respuesta.lastIndexOf('}')
  if (inicio < 0 || fin <= inicio) return null
  try {
    const datos = JSON.parse(respuesta.slice(inicio, fin + 1)) as { english?: unknown; tip?: unknown }
    const english = typeof datos.english === 'string' ? datos.english.trim() : ''
    const tip = typeof datos.tip === 'string' ? datos.tip.trim() : ''
    return english && tip ? { english, tip } : null
  } catch {
    return null
  }
}
