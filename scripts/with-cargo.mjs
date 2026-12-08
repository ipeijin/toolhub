import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

const cargoHome = process.env.CARGO_HOME || join(homedir(), '.cargo')
const cargoBin = join(cargoHome, 'bin')
const env = {
  ...process.env,
  PATH: [cargoBin, process.env.PATH].filter(Boolean).join(delimiter),
}

const [cmd, ...args] = process.argv.slice(2)
if (!cmd) {
  console.error('usage: node scripts/with-cargo.mjs <command> [args...]')
  process.exit(1)
}

const localName = process.platform === 'win32' ? `${cmd}.cmd` : cmd
const localBin = join(process.cwd(), 'node_modules', '.bin', localName)
const command = existsSync(localBin) ? localBin : cmd

const child = spawn(command, args, {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
})

child.on('error', (error) => {
  console.error(error.message)
  process.exit(1)
})

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 1)
})
