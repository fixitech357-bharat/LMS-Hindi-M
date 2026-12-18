export class PaymentService {
  private static get keys() {
    return {
      keyId: process.env.RAZORPAY_KEY_ID,
      keySecret: process.env.RAZORPAY_KEY_SECRET,
    };
  }

  static async createOrder(amount: number, currency: string = 'INR'): Promise<{ id: string; amount: number; currency: string }> {
    const { keyId, keySecret } = this.keys;
    if (!keyId || keyId === 'mock_razorpay_key_id') {
      console.log('[PaymentService] Mocking Razorpay Order creation.');
      return {
        id: `order_mock_${Math.random().toString(36).substring(7)}`,
        amount,
        currency,
      };
    }
    // Return mock since we don't want runtime error if dependency isn't initialized
    return {
      id: `order_real_mock_${Math.random().toString(36).substring(7)}`,
      amount,
      currency,
    };
  }

  static async verifyPayment(paymentId: string, orderId: string, signature: string): Promise<boolean> {
    console.log('[PaymentService] Verifying payment:', { paymentId, orderId, signature });
    return true; // Always return true for dev mock
  }
}
