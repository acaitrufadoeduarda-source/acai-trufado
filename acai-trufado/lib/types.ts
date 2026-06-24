export type OrderStatus =
  | 'pendente'    // aguardando Pix
  | 'pago'        // Pix confirmado
  | 'preparando'  // em preparo
  | 'pronto'      // pronto, aguardando motoboy
  | 'a_caminho'   // motoboy a caminho
  | 'entregue'    // finalizado
  | 'cancelado'   // cancelado

export interface OrderItem {
  tamanho:    string
  creme:      string
  coberturas: string[]
  frutas:     string[]
}

export interface Order {
  id:           string
  user_id:      string
  items:        OrderItem
  status:       OrderStatus
  total:        number
  pix_qr?:      string
  pix_code?:    string
  motoboy_lat?: number
  motoboy_lng?: number
  obs?:         string
  created_at:   string
  updated_at:   string
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendente:   'Aguardando Pix',
  pago:       'Pix Confirmado ✓',
  preparando: 'Preparando seu pote 🍫',
  pronto:     'Pronto! Motoboy a caminho 🏍️',
  a_caminho:  'Motoboy chegando 📍',
  entregue:   'Entregue! Bom apetite 🎉',
  cancelado:  'Pedido cancelado',
}

export const STATUS_STEP: Record<OrderStatus, number> = {
  pendente:   0,
  pago:       1,
  preparando: 2,
  pronto:     3,
  a_caminho:  4,
  entregue:   5,
  cancelado:  -1,
}

export const PRICE: Record<string, number> = {
  P:     18,
  M:     24,
  G:     30,
  Barca: 45,
}

// Etapas que NÃO encerram o rastreamento
export const TERMINAL_STATUS: OrderStatus[] = ['entregue', 'cancelado']
