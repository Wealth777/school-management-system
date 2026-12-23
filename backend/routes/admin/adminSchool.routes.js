const router = require("express").Router();
const controller = require("../../controllers/admin/adminSchool.controller.js");
const validateRequest = require("../../middleware/validateRequest.js");
const {
  createSchoolSchema,
  schoolIdSchema,
  reasonSchema,
  reconsiderSchema,
  listSchoolsSchema,
  activitiesSchema,
} = require("../../validators/admin/adminSchool.validator.js");

router.post(
  "/",
  validateRequest({ body: createSchoolSchema }),
  controller.create,
);

router.get("/statistics", controller.statistics);

router.get(
  "/activities",
  validateRequest({ query: activitiesSchema }),
  controller.platformActivities,
);

router.get("/", validateRequest({ query: listSchoolsSchema }), controller.list);

router.get(
  "/:schoolId/activities",
  validateRequest({ params: schoolIdSchema, query: activitiesSchema }),
  controller.activities,
);

router.patch(
  "/:schoolId/approve",
  validateRequest({ params: schoolIdSchema }),
  controller.approve,
);

router.patch(
  "/:schoolId/reject",
  validateRequest({ params: schoolIdSchema, body: reasonSchema }),
  controller.reject,
);

router.patch(
  "/:schoolId/reconsider",
  validateRequest({ params: schoolIdSchema, body: reconsiderSchema }),
  controller.reconsider,
);

router.patch(
  "/:schoolId/activate",
  validateRequest({ params: schoolIdSchema }),
  controller.activate,
);

router.patch(
  "/:schoolId/suspend",
  validateRequest({ params: schoolIdSchema, body: reasonSchema }),
  controller.suspend,
);

router.patch(
  "/:schoolId/deactivate",
  validateRequest({ params: schoolIdSchema, body: reasonSchema }),
  controller.deactivate,
);

router.get(
  "/:schoolId",
  validateRequest({ params: schoolIdSchema }),
  controller.get,
);

module.exports = router;
