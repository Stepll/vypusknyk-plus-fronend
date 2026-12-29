import { useState } from 'react'
import { Image } from 'antd'
import './Gallery.css'

/** All photos of a product. The chosen one is shown whole, a click opens it on the full screen */
export default function Gallery({ name, images }: { name: string; images: string[] }) {
  const [current, setCurrent] = useState(0)
  const [open, setOpen] = useState(false)

  return (
    <div className="gallery">
      <button type="button" className="gallery__main mat" aria-label="Збільшити фото" onClick={() => setOpen(true)}>
        <img src={images[current]} alt={name} />
      </button>
      {images.length > 1 && (
        <ul>
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                className="mat"
                aria-label={`Фото ${i + 1} з ${images.length}`}
                aria-pressed={i === current}
                onClick={() => setCurrent(i)}
              >
                <img src={src} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Image.PreviewGroup items={images} preview={{ open, current, onOpenChange: setOpen, onChange: setCurrent }} />
    </div>
  )
}
