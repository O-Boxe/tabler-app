<script>
    import loader from '#lib/assets/loader.svg';
    let {
        class: className,
        ...props
    } = $props()
</script>

<img src={loader} class="size-7 {className}" {...props}>