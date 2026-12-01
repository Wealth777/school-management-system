const  router = require("express").Router();
const HTTP_STATUS = require("../constants/httpStatus.js");
                                                                                                            
router.get("/", (req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: "School Management System API is running",
    data: {
      status: "healthy",                               
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = router;