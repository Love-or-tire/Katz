/**
 * Katz — Google Workspace Add-on (Chat + Gmail/Drive/Calendar homepage).
 * Gọi MCP endpoint của Katz qua UrlFetchApp (JSON-RPC 2.0), không cần SDK.
 *
 * Cấu hình: đặt KATZ_MCP_URL trong Script Properties
 *   mặc định: https://katz-mcp.onrender.com/mcp
 */

function katzEndpoint_() {
  const url = PropertiesService.getScriptProperties().getProperty('KATZ_MCP_URL')
  return url || 'https://katz-mcp.onrender.com/mcp'
}

/** Gọi một JSON-RPC message tới Katz MCP. */
function katzRpc_(method, params, id) {
  const payload = { jsonrpc: '2.0', id: id || 1, method: method }
  if (params) payload.params = params
  const res = UrlFetchApp.fetch(katzEndpoint_(), {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  })
  const body = res.getContentText()
  let json
  try { json = JSON.parse(body) } catch (e) { return { error: 'bad-response: ' + body.slice(0, 200) } }
  if (json.error) return { error: json.error.message }
  return json.result
}

/** Gọi tool Katz và trả text gọn. */
function katzTool_(name, args) {
  const result = katzRpc_('tools/call', { name: name, arguments: args || {} })
  if (result && result.error) return 'Lỗi: ' + result.error
  const blocks = (result && result.content) || []
  const text = blocks.filter(function (b) { return b.type === 'text' }).map(function (b) { return b.text }).join('\n')
  return text.length > 4000 ? text.slice(0, 4000) + '\n…(lược bớt)' : text
}

/** Trang chủ: chọn nghề → nhận kế hoạch + bộ công cụ. */
function onHomepage() {
  var card = CardService.newCardBuilder()
  card.setHeader(CardService.newCardHeader()
    .setTitle('Katz')
    .setSubtitle('Bộ luật + 19 tool đa ngành')
    .setImageUrl('https://raw.githubusercontent.com/Love-or-tire/Katz/main/icon.png'))

  var section = CardService.newCardSection().setHeader('Kế hoạch theo nghề')
  section.addWidget(CardService.newTextInput().setFieldName('industry').setTitle('Nghề / lĩnh vực').setValue('luật sư'))
  section.addWidget(CardService.newTextInput().setFieldName('task').setTitle('Việc cần làm'))
  section.addWidget(CardService.newTextButton().setText('Tạo kế hoạch').setOnClickAction(
    CardService.newAction().setFunctionName('onApply')))
  card.addSection(section)

  var section2 = CardService.newCardSection().setHeader('Đọc kết quả')
  section2.addWidget(CardService.newTextInput().setFieldName('readout').setTitle('Loại kết quả (xray-chest, ecg, lab-panel…)').setValue('xray-chest'))
  section2.addWidget(CardService.newTextButton().setText('Xem quy trình đọc').setOnClickAction(
    CardService.newAction().setFunctionName('onReadout')))
  card.addSection(section2)

  var section3 = CardService.newCardSection().setHeader('Kiểm văn bản')
  section3.addWidget(CardService.newTextInput().setFieldName('text').setTitle('Dán văn bản cần kiểm').setMultiline(true))
  section3.addWidget(CardService.newTextButton().setText('Chấm văn phong').setOnClickAction(
    CardService.newAction().setFunctionName('onAudit')))
  card.addSection(section3)

  card.addSection(CardService.newCardSection().addWidget(
    CardService.newTextParagraph().setText('<a href="https://github.com/Love-or-tire/Katz">github.com/Love-or-tire/Katz</a> · tác giả Love-or-tire')))
  return card.build()
}

function onApply(e) {
  var industry = (e.formInputs.industry || [''])[0] || 'luật sư'
  var task = (e.formInputs.task || [''])[0] || ''
  var text = katzTool_('katz_apply', { industry: industry, task: task })
  return CardService.newActionResponseBuilder()
    .setNavigation(CardService.newNavigation().pushCard(resultCard_('Kế hoạch: ' + industry, text)))
    .build()
}

function onReadout(e) {
  var query = (e.formInputs.readout || [''])[0] || 'xray-chest'
  var text = katzTool_('katz_readout', { query: query })
  return CardService.newActionResponseBuilder()
    .setNavigation(CardService.newNavigation().pushCard(resultCard_('Quy trình đọc: ' + query, text)))
    .build()
}

function onAudit(e) {
  var text = (e.formInputs.text || [''])[0] || ''
  var report = katzTool_('katz_audit', { text: text })
  return CardService.newActionResponseBuilder()
    .setNavigation(CardService.newNavigation().pushCard(resultCard_('Điểm văn phong', report)))
    .build()
}

function resultCard_(title, body) {
  var card = CardService.newCardBuilder()
  card.setHeader(CardService.newCardHeader().setTitle(title))
  card.addSection(CardService.newCardSection().addWidget(
    CardService.newTextParagraph().setText('<pre>' + String(body).replace(/</g, '&lt;').slice(0, 3500) + '</pre>')))
  card.addSection(CardService.newCardSection().addWidget(
    CardService.newTextButton().setText('Quay lại').setOnClickAction(
      CardService.newAction().setFunctionName('onHomepageBack'))))
  return card.build()
}

function onHomepageBack() {
  return CardService.newActionResponseBuilder()
    .setNavigation(CardService.newNavigation().popToRoot())
    .build()
}

/** Chat: gõ "katz <nghề> | <việc>" để nhận kế hoạch ngay trong Google Chat. */
function onMessage(event) {
  var text = (event && event.message && event.message.text) || ''
  var body = text.replace(/^katz\s*/i, '').trim()
  if (!body) return { text: 'Dùng: katz <nghề> | <việc cần làm>' }
  var parts = body.split('|')
  var industry = (parts[0] || '').trim()
  var task = (parts[1] || '').trim()
  return { text: katzTool_('katz_apply', { industry: industry, task: task }) }
}