# Coastline used for arrival detection

Source: Natural Earth, `ne_10m_admin_0_countries.geojson`, geometry selected by
`ADM0_A3 = FLK`; all 15 land polygons retained, plus eight offshore polygons
from `ne_10m_minor_islands.geojson` within the archipelago. The offshore layer
includes Isla Beauchêne and Isla de los Leones Marinos. Coordinates are rounded
to 5 decimals.

https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson

https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_minor_islands.geojson

Natural Earth data is public domain:
https://www.naturalearthdata.com/about/terms-of-use/

Only geometry is bundled. Source political labels are not used in the interface.
The modest shoreline tolerance is documented in the detection function.
This is a generalized geographic check, not survey-grade or legal boundary data.
