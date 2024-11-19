import { router } from "../../def";
import { changeParserMethod } from "./changeParser";
import { getChunkImage } from "./getChunkImage";
import { getDocChunksWithImages } from "./getChunklist";
import { renameDocument } from "./renameDocs";

export const docs = router({
  renameDocument,
  changeParserMethod,
  getChunkImage,
  getDocChunksWithImages,
});
