/* where the desktop app begins. on windows, a freshly downloaded copy is first started just to take the old one's place */
'use strict';
if(process.env.HATCH_REPLACE)require('./replace');else require('./main');
