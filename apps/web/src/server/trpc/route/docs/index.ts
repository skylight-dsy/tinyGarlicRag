import { router } from "../../def";
import { changeParserMethod } from "./changeParser";
import { changeStatus } from "./changeQAStatus";
import { editChunkContent } from "./editChunk";
import { enableChunksMethod } from "./enableChunk";
import { getChunkImage } from "./getChunkImage";
import { getDocChunksWithImages } from "./getChunklist";
import { importExpertAnswers } from "./importQuestion";
import { removeChunksMethod } from "./removeChunk";
import { renameDocument } from "./renameDocs";
import { submitAnswerMethod } from "./setQAChunk";

export const docs = router({
  renameDocument,
  changeParserMethod,
  getChunkImage,
  getDocChunksWithImages,
  editChunkContent,
  removeChunksMethod,
  enableChunksMethod,
  submitAnswerMethod,
  changeStatus,
  importExpertAnswers,
});
