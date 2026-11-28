// [ClaimSense] Deps: zod | Purpose: Express middleware that validates req.body/query against a Zod schema.
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: result.error.flatten().fieldErrors
      });
    }
    req[source] = result.data;
    next();
  };
}

module.exports = { validate };
