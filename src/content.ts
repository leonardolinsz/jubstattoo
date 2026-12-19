// Conteúdo editável da landing. Adicionar uma foto = adicionar um item em `works`.
// Textos marcados com [placeholder] devem ser trocados pela artista.

export const SITE = {
  name: 'Julia Camillo',
  handle: '@jubstattoo',
  instagram: 'https://instagram.com/jubstattoo',
  title: 'Julia Camillo | Tatuagem tradicional e botânica | @jubstattoo',
  description:
    'Tatuagens em estilo tradicional com elementos botânicos. Agende seu atendimento pelo WhatsApp.',
  whatsappMessage: 'Olá! Vi seu trabalho no site e gostaria de agendar uma tatuagem.',
} as const

const env = import.meta.env as Record<string, string | undefined>
export const WHATSAPP_NUMBER: string = env["VITE_WHATSAPP_NUMBER"] ?? ""

export const ABOUT = {
  image: '/images/about.jpg',
  bio: `Oiii, eu sou a Ju!

Sempre gostei de desenhar e criar, desde pequena fazia minhas artes em papéis, paredes e telas. Com o tempo, decidi levar essa paixão para a tatuagem!
Fiz um curso onde aprendi como eternizar artes na pele e assim poder iniciar minha trajetória na área. Hoje, compartilho um pouquinho do que eu faço através das tatuagens!`,
} as const

export interface Work {
  src: string
  alt: string
}

export const works: Work[] = [
  { src: '/images/works/01.jpg', alt: 'Trabalho 1 da artista Julia Camillo' },
  { src: '/images/works/02.jpg', alt: 'Trabalho 2 da artista Julia Camillo' },
  { src: '/images/works/03.jpg', alt: 'Trabalho 3 da artista Julia Camillo' },
  { src: '/images/works/04.jpg', alt: 'Trabalho 4 da artista Julia Camillo' },
  { src: '/images/works/05.jpg', alt: 'Trabalho 5 da artista Julia Camillo' },
  { src: '/images/works/06.jpg', alt: 'Trabalho 6 da artista Julia Camillo' },
  { src: '/images/works/07.jpg', alt: 'Trabalho 7 da artista Julia Camillo' },
  { src: '/images/works/08.jpg', alt: 'Trabalho 8 da artista Julia Camillo' },
  { src: '/images/works/09.jpg', alt: 'Trabalho 9 da artista Julia Camillo' },
]

// Texto literal fornecido pela artista. Não reescrever, corrigir nem reordenar.
export const CARE_TIPS: readonly string[] = [
  'beber MUITA água',
  'não entrar no Mar / Piscina',
  'não passar hidratante, apenas a pomada após o terceiro dia após a tatuagem',
  'cuidar a alimentação, evitando excessos (comidas gordurosas, remosas, peixe cru, chocolates etc…) por 07 dias.',
  'evitar bebida alcoólica durante 02 dias.',
  'cuidado com mãos sujas',
  'roupas justas podem causar irritação pelo atrito',
  'animais de estimação podem proliferar bactérias.',
  'após o banho retirar o plástico e limpar com a mão em água corrente, se tiver sabonete neutro pode usar, evitar sabonete em barra.',
  'Secar com um papel toalha ou toalha limpa. Esse processo por dois dias',
  'Ao dormir cobrir a tattoo com filme plástico, por dois dias. Ao acordar retirar e higienizar.',
  'Quando entrar no processo de regeneração da pele, vai começar a coçar (processo normal).',
  'Não Coçar e não arrancar as cascas',
]
