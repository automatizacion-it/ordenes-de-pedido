import { useEffect, useRef } from 'react'

// Escáner de QR usando la cámara del celular/tablet (librería html5-qrcode).
// onResultado recibe el texto leído (aquí, el numero_orden).
export default function QRScanner({ onResultado, onError }) {
  const contenedorRef = useRef(null)
  const scannerRef = useRef(null)

  useEffect(() => {
    let activo = true

    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (!activo || !contenedorRef.current) return
      const scanner = new Html5Qrcode(contenedorRef.current.id)
      scannerRef.current = scanner

      Html5Qrcode.getCameras()
        .then((camaras) => {
          if (!camaras || camaras.length === 0) throw new Error('No se encontró cámara disponible.')
          const camaraId = camaras[camaras.length - 1].id // suele ser la trasera en celulares
          return scanner.start(
            camaraId,
            { fps: 10, qrbox: 220 },
            (textoDecodificado) => {
              onResultado(textoDecodificado)
            },
            () => {} // ignorar frames sin QR
          )
        })
        .catch((err) => onError?.(err.message || 'No se pudo acceder a la cámara.'))
    })

    return () => {
      activo = false
      if (scannerRef.current) {
        scannerRef.current.stop().then(() => scannerRef.current.clear()).catch(() => {})
      }
    }
  }, [onResultado, onError])

  return <div id="lector-qr" ref={contenedorRef} className="mx-auto w-full max-w-xs overflow-hidden rounded-xl" />
}
