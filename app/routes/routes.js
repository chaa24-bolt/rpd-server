const express = require("express");
const router = express.Router();
const generatePDF = require("../pdf-generator/document-generator");
const generateWord = require("../pdf-generator/word-generator");
const { pool } = require("../../config/db");
const TokenService = require("../services/Token");

const RpdChangeableValuesController = require("../controllers/rpdChangeableValuesController");
const rpdChangeableValuesController = new RpdChangeableValuesController(pool);

router.get(
  "/rpd-changeable-values",
  rpdChangeableValuesController.getChangeableValues.bind(
    rpdChangeableValuesController
  )
);
router.put(
  "/rpd-changeable-values/:id",
  rpdChangeableValuesController.updateChangeableValue.bind(
    rpdChangeableValuesController
  )
);

const RpdProfileTemplatesController = require("../controllers/rpdProfileTemplatesController");
const rpdProfileTemplatesController = new RpdProfileTemplatesController(pool);

router.post(
  "/rpd-profile-templates",
  rpdProfileTemplatesController.getJsonProfile.bind(
    rpdProfileTemplatesController
  )
);
router.put(
  "/update-json-value/:id",
  rpdProfileTemplatesController.updateById.bind(rpdProfileTemplatesController)
);
router.put(
  "/upset-template-comment/:id",
  TokenService.checkAccess,
  rpdProfileTemplatesController.upsetTemplateComment.bind(
    rpdProfileTemplatesController
  )
);
router.delete(
  "/delete-template-comment/:id",
  TokenService.checkAccess,
  rpdProfileTemplatesController.deleteTemplateComment.bind(
    rpdProfileTemplatesController
  )
);
router.get(
  "/find-by-criteria",
  rpdProfileTemplatesController.findByCriteria.bind(
    rpdProfileTemplatesController
  )
);
router.post(
  "/find-or-create-profile-template",
  rpdProfileTemplatesController.findOrCreate.bind(rpdProfileTemplatesController)
);
router.post(
  "/copy-template-data",
  rpdProfileTemplatesController.copyTemplateData.bind(
    rpdProfileTemplatesController
  )
);
router.post(
  "/copy-template-content",
  rpdProfileTemplatesController.copyTemplateContent.bind(
    rpdProfileTemplatesController
  )
);
router.get(
  "/get-changeable-values",
  rpdProfileTemplatesController.getChangeableValues.bind(
    rpdProfileTemplatesController
  )
);
router.post(
  "/generate-assessment-funds-docx",
  rpdProfileTemplatesController.generateAssessmentFundsDocx.bind(
    rpdProfileTemplatesController
  )
);

const SpecProfilesController = require("../controllers/specProfilesController");
const specProfilesController = new SpecProfilesController(pool);

router.get(
  "/spec-profiles",
  specProfilesController.getProfiles.bind(specProfilesController)
);

const Rpd1cExchangeController = require("../controllers/rpd1cExchangeController");
const rpd1cExchangeController = new Rpd1cExchangeController(pool);

router.post(
  "/set-results-data",
  rpd1cExchangeController.setResultsData.bind(rpd1cExchangeController)
);
router.post(
  "/find-rpd",
  rpd1cExchangeController.findRpd.bind(rpd1cExchangeController)
);
router.post(
  "/create-profile-template-from-1c",
  rpd1cExchangeController.createTemplate.bind(rpd1cExchangeController)
);
router.get(
  "/get-results-data",
  rpd1cExchangeController.getResultsData.bind(rpd1cExchangeController)
);

const TeacherTemplatesController = require("../controllers/teacherTemplatesController");
const teacherTemplatesController = new TeacherTemplatesController(pool);

router.post(
  "/send-template-to-teacher",
  teacherTemplatesController.bindTemplateWithTeacher.bind(
    teacherTemplatesController
  )
);
router.post(
  "/find-teacher-templates",
  teacherTemplatesController.findTeacherTemplates.bind(
    teacherTemplatesController
  )
);
router.post(
  "/set-template-status",
  teacherTemplatesController.setTemplateStatus.bind(teacherTemplatesController)
);

const RpdComplectsController = require("../controllers/rpdComplectsController");
const rpdComplectsController = new RpdComplectsController(pool);

const ComplectSyncController = require("../controllers/complectSyncController");
const complectSyncController = new ComplectSyncController(pool);

router.post(
  "/find_rpd_complect",
  TokenService.checkAccess,
  rpdComplectsController.findRpdComplect.bind(rpdComplectsController)
);
router.post(
  "/create_rpd_complect",
  TokenService.checkAccess,
  rpdComplectsController.createRpdComplect.bind(rpdComplectsController)
);
router.get(
  "/get-rpd-complects",
  TokenService.checkAccess,
  rpdComplectsController.getRpdComplects.bind(rpdComplectsController)
);
router.post(
  "/delete_rpd_complect",
  rpdComplectsController.deleteRbdComplect.bind(rpdComplectsController)
);
router.post(
  "/complects/sync/preview",
  TokenService.checkAccess,
  complectSyncController.preview.bind(complectSyncController)
);
router.post(
  "/complects/sync/apply",
  TokenService.checkAccess,
  complectSyncController.apply.bind(complectSyncController)
);
router.post(
  "/acknowledge-field-changes",
  TokenService.checkAccess,
  complectSyncController.acknowledgeFieldChanges.bind(complectSyncController)
);

const TemplateStatusController = require("../controllers/templateStatusController");
const templateStatusController = new TemplateStatusController(pool);
router.post(
  "/get-template-history",
  templateStatusController.getTemplateHistory.bind(templateStatusController)
);

const findBooks = require("../modules/findBooks");
router.post("/find-books", findBooks);

const extractPublicationYear = (bookText) => {
  if (!bookText || typeof bookText !== "string") return null;

  const cleanText = bookText.replace(/<[^>]*>/g, " ");

  const years = cleanText.match(/\b(19|20)\d{2}\b/g);

  if (!years || years.length === 0) return null;

  const numericYears = years
    .map((year) => Number(year))
    .filter((year) => year >= 1900 && year <= new Date().getFullYear());

  if (numericYears.length === 0) return null;

  return Math.max(...numericYears);
};

const checkBooksList = (books, discipline, type) => {
  const currentYear = new Date().getFullYear();

  if (!Array.isArray(books)) return [];

  return books
    .map((book) => {
      const year = extractPublicationYear(book);

      if (!year) return null;

      const age = currentYear - year;

      if (age <= 5) return null;

      return {
        discipline,
        type,
        book,
        year,
        age,
        status: "Старше 5 лет",
      };
    })
    .filter(Boolean);
};

router.post("/check-bibliography", TokenService.checkAccess, async (req, res) => {
  try {
    const { complectId } = req.body;

    if (!complectId) {
      return res.status(400).json({
        message: "Не передан идентификатор комплекта",
      });
    }

    const complectResult = await pool.query(
      `
        SELECT id
        FROM rpd_complects
        WHERE id::text = $1::text OR uuid::text = $1::text
        LIMIT 1
      `,
      [String(complectId)]
    );

    const complect = complectResult.rows[0];

    if (!complect) {
      return res.status(404).json({
        message: "Комплект РПД не найден",
      });
    }

    const templatesResult = await pool.query(
      `
        SELECT
          id,
          disciplins_name,
          textbook,
          additional_textbook
        FROM rpd_profile_templates
        WHERE id_rpd_complect = $1
        ORDER BY disciplins_name
      `,
      [complect.id]
    );

    const oldBooks = templatesResult.rows.flatMap((template) => {
      const discipline = template.disciplins_name || "Без названия дисциплины";

      const oldTextbooks = checkBooksList(
        template.textbook,
        discipline,
        "Основная литература"
      );

      const oldAdditionalTextbooks = checkBooksList(
        template.additional_textbook,
        discipline,
        "Дополнительная литература"
      );

      return [...oldTextbooks, ...oldAdditionalTextbooks];
    });

    return res.json({
      checkedDisciplinesCount: templatesResult.rows.length,
      oldBooksCount: oldBooks.length,
      oldBooks,
    });
  } catch (error) {
    console.error("Ошибка проверки библиографии:", error);

    return res.status(500).json({
      message: "Ошибка проверки библиографии",
    });
  }
});

const UsersController = require("../controllers/usersController");
const usersController = new UsersController(pool);
router.get("/get-users", usersController.findUsers.bind(usersController));
router.post("/add-user", usersController.addUser.bind(usersController));
router.post(
  "/update-user-role",
  usersController.updateUserRole.bind(usersController)
);
router.delete(
  "/delete-user/:userId",
  usersController.deleteUser.bind(usersController)
);

router.get("/generate-pdf", async (req, res) => {
  try {
    const { id } = req.query;
    const pdfBuffer = await generatePDF(id);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=example.pdf");

    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating PDF:", error);
    res.status(500).send("Error generating PDF");
  }
});

router.get("/generate-docx", async (req, res) => {
  try {
    const { id } = req.query;
    const docxBuffer = await generateWord(id);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.setHeader("Content-Disposition", "attachment; filename=example.docx");

    res.send(docxBuffer);
  } catch (error) {
    console.error("Error generating DOCX:", error);
    res.status(500).send("Error generating DOCX");
  }
});

module.exports = router;
