class TimingReporter {
  constructor(options) {
    this.options = options;
  }

  onTestEnd(test, result) {
    const duration = result.duration;
    const durationSeconds = (duration / 1000).toFixed(2);
    console.log(`✓ ${test.title}: ${durationSeconds}s`);
  }

  onEnd(result) {
    console.log(`\nTest suite completed in ${(result.duration / 1000).toFixed(2)}s`);
  }
}

module.exports = TimingReporter;
