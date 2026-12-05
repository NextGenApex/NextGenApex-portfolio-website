class ApexLogo extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <svg class="brand-logo" width="125" height="28" viewBox="0 0 250 56" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M4 52V12H18.5L44 35L74 6L83 15L44 50L16 25V52H4Z" fill="currentColor" />
        <path d="M77 26L86 18L115 52H100L77 26Z" fill="currentColor" />
        <g class="apex-crystal">
          <path d="M51 52L72 32V52H51Z" fill="#1D63FF" />
          <path class="apex-crystal-facet" d="M72 32L83 52H72V32Z" fill="#1D63FF" />
        </g>
        <g fill="currentColor">
          <path d="M132 42L144.5 18H150.5L163 42H156.5L147.5 24.5L138.5 42H132Z" />
          <path d="M168 18H182.5C187.8 18 191 20.8 191 25.5C191 30.2 187.8 33 182.5 33H173.8V42H168V18ZM173.8 28.2H181.8C184.1 28.2 185.3 27.2 185.3 25.5C185.3 23.8 184.1 22.8 181.8 22.8H173.8V28.2Z" />
          <path d="M196 18H216V22.8H201.8V27.5H214V32.2H201.8V37.2H216.5V42H196V18Z" />
          <path d="M220.5 18H227.2L234.5 26.8L241.8 18H248.5L238 30L249 42H242.2L234.5 33.2L226.8 42H220L231 30L220.5 18Z" />
        </g>
      </svg>
    `;
  }
}

customElements.define("apex-logo", ApexLogo);
