import * as paymentService from "../services/paymentService.js";

const payRemainingBalance = async (req, res) => {
  try {
    const data = await paymentService.payRemainingBalance(
      req.accountId,
      req.params.bookingId,
      { method: req.body?.method || "VNPAY" },
    );
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const markCodPaymentPaid = async (req, res) => {
  try {
    const payment = await paymentService.markCodPaymentPaid(
      req.params.paymentId,
    );
    return res.status(200).json({
      success: true,
      message: "COD payment marked as paid",
      payment,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const getRevenueSummary = async (req, res) => {
  try {
    const summary = await paymentService.getRevenueSummary({
      from: req.query.from,
      to: req.query.to,
    });
    return res.status(200).json({
      success: true,
      summary,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

export { payRemainingBalance, markCodPaymentPaid, getRevenueSummary };
