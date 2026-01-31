import chalk from 'chalk';

export function createProgressBar(width: number = 30): (current: number, total: number, label: string) => void {
  let lastLine = '';

  return (current: number, total: number, label: string) => {
    const percent = Math.round((current / total) * 100);
    const filled = Math.round((current / total) * width);
    const empty = width - filled;

    const bar = chalk.green('█'.repeat(filled)) + chalk.dim('░'.repeat(empty));
    const line = `\r${bar} ${percent}% ${chalk.dim(label.padEnd(30))}`;

    // Only update if changed
    if (line !== lastLine) {
      process.stdout.write(line);
      lastLine = line;
    }

    if (current === total) {
      process.stdout.write('\n');
    }
  };
}

export function spinner(): { start: (text: string) => void; stop: () => void } {
  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  let interval: ReturnType<typeof setInterval> | null = null;
  let frameIndex = 0;

  return {
    start: (text: string) => {
      interval = setInterval(() => {
        process.stdout.write(`\r${chalk.cyan(frames[frameIndex])} ${text}`);
        frameIndex = (frameIndex + 1) % frames.length;
      }, 80);
    },
    stop: () => {
      if (interval) {
        clearInterval(interval);
        process.stdout.write('\r' + ' '.repeat(50) + '\r');
      }
    },
  };
}
