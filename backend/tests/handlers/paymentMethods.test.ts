import { describe, expect, it, beforeAll, mock } from 'bun:test';

beforeAll(() => {
  // paymentHandler imports the database, mail and i18n layers at load time; none are used by the validator.
  mock.module('../../src/config/typeorm', () => ({
    AppDataSource: { isInitialized: true, getRepository: () => ({}) } as never,
  }));
  mock.module('../../src/middleware/auth', () => ({ authenticate: async () => {} }));
  mock.module('../../src/middleware/authorize', () => ({ authorize: () => async () => {} }));
  mock.module('../../src/middleware/featureToggle', () => ({ requireFeature: async () => true }));
  mock.module('../../src/services/mailService', () => ({ sendMail: async () => {} }));
  mock.module('../../src/services/sureFinanceService', () => ({ recordOrderPayment: async () => {} }));
  mock.module('../../src/i18n', () => ({ createT: () => (key: string) => key, getMessages: () => ({}) }));
  mock.module('../../src/models/order.entity', () => ({ Order: class Order {} }));
  mock.module('../../src/models/coupon.entity', () => ({ Coupon: class Coupon {} }));
  mock.module('../../src/models/couponUse.entity', () => ({ CouponUse: class CouponUse {} }));
  mock.module('../../src/models/user.entity', () => ({ User: class User {} }));
  mock.module('../../src/models/plan.entity', () => ({ Plan: class Plan {} }));
  mock.module('../../src/models/node.entity', () => ({ Node: class Node {} }));
  mock.module('../../src/models/panelSetting.entity', () => ({ PanelSetting: class PanelSetting {} }));
});

function validate(method: unknown): boolean {
  const { validatePaymentMethod } = require('../../src/handlers/paymentHandler');
  return validatePaymentMethod(method);
}

function cryptoMethod(network: string, address: string, currency: string) {
  return { id: currency.toLowerCase(), type: 'crypto', label: `${currency} wallet`, enabled: true, address, currency, network };
}

describe('validatePaymentMethod (crypto networks)', () => {
  it('accepts the existing bitcoin network', () => {
    expect(validate(cryptoMethod('bitcoin', 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', 'BTC'))).toBe(true);
  });

  it('accepts a Nano (XNO) wallet', () => {
    expect(validate(cryptoMethod('nano', 'nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3', 'XNO'))).toBe(true);
  });

  it('still rejects an unknown network', () => {
    expect(validate(cryptoMethod('not-a-chain', 'abc', 'XYZ'))).toBe(false);
  });
});
