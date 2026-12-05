'use strict';

const crypto = require('crypto');

/**
 * Source of uniformly distributed floats in [0, 1).
 * Mirrors app/domain/recommendation/randomness_provider.py: both runtimes
 * draw from the operating system's CSPRNG so neither is more predictable
 * than the other.
 */
class RandomnessProvider {
  nextFloat() {
    // 48 bits of entropy is the most that divides cleanly into a double.
    return crypto.randomBytes(6).readUIntBE(0, 6) / 2 ** 48;
  }
}

module.exports = { RandomnessProvider };
