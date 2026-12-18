import { useEffect, useRef, useState } from 'react'

// Ô nhập ngày/giờ luôn hiển thị theo kiểu Việt Nam: dd/mm/yyyy và giờ 24 tiếng (hh:mm).
// Trình duyệt tự quyết định định dạng của input type=date, nên ở đây dùng ô chữ
// và giữ một input date ẩn để mở lịch chọn ngày.

interface MaskConfig {
  segments: number[]
  separators: string[]
  maxLength: number
}

// Kiểu gõ: tự chèn '/' và ':' khi người dùng chỉ nhập số.
const DATE_MASK: MaskConfig = { segments: [2, 2, 4], separators: ['/', '/'], maxLength: 8 }
const DATETIME_MASK: MaskConfig = { segments: [2, 2, 4, 2, 2], separators: ['/', '/', ' ', ':'], maxLength: 12 }

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

// Chèn dấu phân cách vào chuỗi số: 01052027 -> 01/05/2027.
function maskDigits(raw: string, mask: MaskConfig): string {
  const digits = raw.replace(/\D/g, '').slice(0, mask.maxLength)
  let out = ''
  let cursor = 0
  for (let i = 0; i < mask.segments.length; i += 1) {
    if (cursor >= digits.length) break
    if (i > 0) out += mask.separators[i - 1]
    out += digits.slice(cursor, cursor + mask.segments[i])
    cursor += mask.segments[i]
  }
  return out
}

function digitsOf(text: string): string {
  return text.replace(/\D/g, '')
}

// Kiểm tra ngày có thật (loại 31/02, 32/13...).
function isValidDate(day: number, month: number, year: number): boolean {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return false
  if (year < 1900 || year > 2999) return false
  if (month < 1 || month > 12) return false
  const d = new Date(year, month - 1, day)
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day
}

// 'yyyy-mm-dd' -> 'dd/mm/yyyy' để hiển thị.
function isoDateToText(value: string): string {
  if (!value) return ''
  const [y, m, d] = value.slice(0, 10).split('-')
  if (!y || !m || !d) return ''
  return `${d}/${m}/${y}`
}

// 'yyyy-mm-ddThh:mm' -> 'dd/mm/yyyy hh:mm' để hiển thị.
function isoDateTimeToText(value: string): string {
  if (!value) return ''
  const [datePart, timePart = ''] = value.split('T')
  const dateText = isoDateToText(datePart)
  if (!dateText) return ''
  const [h = '00', mi = '00'] = timePart.split(':')
  return `${dateText} ${h.slice(0, 2)}:${mi.slice(0, 2)}`
}

// 'dd/mm/yyyy' -> 'yyyy-mm-dd'. Trả về '' nếu chưa đủ hoặc sai.
function textToIsoDate(text: string): string {
  const digits = digitsOf(text)
  if (digits.length !== 8) return ''
  const day = Number(digits.slice(0, 2))
  const month = Number(digits.slice(2, 4))
  const year = Number(digits.slice(4, 8))
  if (!isValidDate(day, month, year)) return ''
  return `${year}-${pad2(month)}-${pad2(day)}`
}

// 'dd/mm/yyyy hh:mm' -> 'yyyy-mm-ddThh:mm'. Không nhập giờ thì lấy 00:00.
function textToIsoDateTime(text: string): string {
  const isoDate = textToIsoDate(text)
  if (!isoDate) return ''
  const digits = digitsOf(text)
  const hour = digits.length >= 10 ? Number(digits.slice(8, 10)) : 0
  const minute = digits.length >= 12 ? Number(digits.slice(10, 12)) : 0
  if (hour > 23 || minute > 59) return ''
  if (digits.length === 9 || digits.length === 11) return ''
  return `${isoDate}T${pad2(hour)}:${pad2(minute)}`
}

interface BaseProps {
  // Giá trị theo ISO để gửi API: 'yyyy-mm-dd' hoặc 'yyyy-mm-ddThh:mm'.
  value: string
  onChange: (value: string) => void
}

// Phần khung dùng chung: ô chữ, nút mở lịch, input date ẩn.
function TextDateBase({
  text,
  placeholder,
  error,
  inputMode,
  onTextChange,
  onBlur,
  pickerValue,
  onPicked,
}: {
  text: string
  placeholder: string
  error: string | null
  inputMode: 'numeric' | 'text'
  onTextChange: (raw: string) => void
  onBlur: () => void
  pickerValue: string
  onPicked: (value: string) => void
}) {
  const pickerRef = useRef<HTMLInputElement>(null)

  function openPicker() {
    const picker = pickerRef.current as (HTMLInputElement & { showPicker?: () => void }) | null
    if (!picker) return
    try {
      picker.showPicker?.()
    } catch {
      picker.focus()
      picker.click()
    }
  }

  return (
    <div>
      <div className="date-input">
        <input
          type="text"
          inputMode={inputMode}
          value={text}
          placeholder={placeholder}
          aria-invalid={error ? 'true' : undefined}
          onChange={(e) => onTextChange(e.target.value)}
          onBlur={onBlur}
        />
        <button type="button" className="date-input-btn" onClick={openPicker} aria-label="Mở lịch chọn ngày">
          📅
        </button>
        <input
          ref={pickerRef}
          type="date"
          className="date-input-native"
          tabIndex={-1}
          aria-hidden="true"
          value={pickerValue}
          onChange={(e) => onPicked(e.target.value)}
        />
      </div>
      {error && <small className="field-error">{error}</small>}
    </div>
  )
}

// Ô nhập ngày: hiển thị dd/mm/yyyy.
export function DateInput({ value, onChange }: BaseProps) {
  const [text, setText] = useState(() => isoDateToText(value))
  const [error, setError] = useState<string | null>(null)

  // Form nạp dữ liệu mới (mở hộp thoại sửa) thì cập nhật lại ô nhập.
  useEffect(() => {
    if (textToIsoDate(text) !== value) {
      setText(isoDateToText(value))
      setError(null)
    }
    // Chỉ đồng bộ khi value từ bên ngoài thay đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  function handleText(raw: string) {
    const deleting = raw.length < text.length
    let digits = digitsOf(raw)
    // Xoá dấu '/' thì xoá luôn chữ số trước nó.
    if (deleting && /\/$/.test(raw)) digits = digits.slice(0, -1)
    const nextText = maskDigits(digits, DATE_MASK)
    setText(nextText)
    setError(null)
    onChange(textToIsoDate(nextText))
  }

  function handleBlur() {
    if (!text) {
      setError(null)
      return
    }
    if (!textToIsoDate(text)) {
      setError('Ngày không hợp lệ, nhập theo dạng dd/mm/yyyy')
      onChange('')
    }
  }

  return (
    <TextDateBase
      text={text}
      placeholder="dd/mm/yyyy"
      error={error}
      inputMode="numeric"
      onTextChange={handleText}
      onBlur={handleBlur}
      pickerValue={value}
      onPicked={(picked) => {
        setText(isoDateToText(picked))
        setError(null)
        onChange(picked)
      }}
    />
  )
}

// Ô nhập ngày và giờ: hiển thị dd/mm/yyyy hh:mm, giờ 24 tiếng.
export function DateTimeInput({ value, onChange }: BaseProps) {
  const [text, setText] = useState(() => isoDateTimeToText(value))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (textToIsoDateTime(text) !== value) {
      setText(isoDateTimeToText(value))
      setError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  function handleText(raw: string) {
    const deleting = raw.length < text.length
    let digits = digitsOf(raw)
    if (deleting && /[\/: ]$/.test(raw)) digits = digits.slice(0, -1)
    const nextText = maskDigits(digits, DATETIME_MASK)
    setText(nextText)
    setError(null)
    onChange(textToIsoDateTime(nextText))
  }

  function handleBlur() {
    if (!text) {
      setError(null)
      return
    }
    if (!textToIsoDateTime(text)) {
      setError('Thời gian không hợp lệ, nhập theo dạng dd/mm/yyyy hh:mm')
      onChange('')
    }
  }

  function handlePicked(picked: string) {
    // Lịch chỉ trả ngày: giữ lại giờ đang nhập nếu có.
    const digits = digitsOf(text)
    const timeDigits = digits.length >= 12 ? digits.slice(8, 12) : '0000'
    const nextText = `${isoDateToText(picked)} ${timeDigits.slice(0, 2)}:${timeDigits.slice(2, 4)}`
    setText(nextText)
    setError(null)
    onChange(textToIsoDateTime(nextText))
  }

  return (
    <TextDateBase
      text={text}
      placeholder="dd/mm/yyyy hh:mm"
      error={error}
      inputMode="numeric"
      onTextChange={handleText}
      onBlur={handleBlur}
      pickerValue={value.slice(0, 10)}
      onPicked={handlePicked}
    />
  )
}
