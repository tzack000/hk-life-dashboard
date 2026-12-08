## Why

房产看板把几类有问题的数据当成中原地产成交在用：买卖页全部是本地生成的数字，却和租房一样标明「中原地产」；没有真实租赁的月份也会悄悄换成模拟数。真实租赁的楼层被渲染成 `低層F/undefinedF`，房型筛选按「1房 / 2房」去对，一条都对不上。楼盘名单里还有中原对不上的盘，八号花园放在大埔，Monaco Marine 的近期成交记在 Monaco One 名下。新盘列表把首售已超过两年、又没有后续关键日期的项目继续标成「发售中」。

## What Changes

- 租房、购房都只展示中原成交。服务器文件可读时，某月没有成交就显示空状态，不再补模拟数；文件读不到时才降级，并标明模拟生成。
- 成交爬虫同时收录租赁和买卖。面积或价格无效的记录不入库、不导出。再次采集时按地址文本把成交归到更具体的楼盘，修正 Monaco Marine 被记成 Monaco One 的记录。
- 楼层按中原的低层 / 中层 / 高层展示和筛选。单位列显示室号，不再拼总楼层。
- 删掉中原没有的 AIRSIDE、荃湾西站·柏傲湾II、绿汇·雅轩。八号花园改到荃湾西。天晋改为采集整个屋苑，城·点加入采集。已核对的楼盘地址按中原更正。
- 新盘里，发售中且下一关键日期早于 24 个月前、又没有更新的未来日期时，改为「已售罄」。已经过去的日期不再当作「下一关键日期」。

## Capabilities

### New Capabilities

- `property-transactions`: 启德、荃湾西、大埔墟、将军澳的租赁与买卖成交，包括来源标注、空月份、楼层筛选和楼盘归属

### Modified Capabilities

- `hk-new-launches`: 过期的「发售中」改为「已售罄」，过去的日期不再显示为下一关键日期

## Impact

- `scraper/scrape_centanet.py`：楼盘清单、归属、租赁与买卖导出、无效记录
- `scraper/scrape_new_launches.py`：销售状态与关键日期
- `src/data/estates.ts`、`src/hooks/use-rental-data.ts`、`src/hooks/use-new-launches.ts`、成交表和趋势图
- 服务器上的 `transactions.json`、`new-launches.json` 要等爬虫重新跑过才换成修正后的数据；前端会先把现有文件里能判断的问题显示对
