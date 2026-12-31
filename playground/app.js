import { calculateReading } from "../dist/index.js"

const input = document.querySelector("#input")
const output = document.querySelector("#output")
const error = document.querySelector("#error")

document.querySelector("#run").addEventListener("click", () => {
  error.textContent = ""
  output.value = ""

  try {
    const parsed = JSON.parse(input.value)
    const result = calculateReading(parsed)
    output.value = JSON.stringify(result, null, 2)
  } catch (cause) {
    error.textContent = cause instanceof Error ? cause.message : String(cause)
  }
})
