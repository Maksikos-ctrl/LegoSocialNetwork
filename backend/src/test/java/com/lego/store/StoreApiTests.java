package com.lego.store;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StoreApiTests {

    @Autowired
    MockMvc mvc;

    final JsonMapper json = JsonMapper.builder().build();

    @Test
    void catalogIsSeededAndFilterable() throws Exception {
        mvc.perform(get("/themes")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(14));

        mvc.perform(get("/sets").param("theme", "technic").param("sort", "price-asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].theme.slug").value("technic"))
                .andExpect(jsonPath("$.totalElements").value(6));

        mvc.perform(get("/sets").param("q", "falcon"))
                .andExpect(jsonPath("$.totalElements").value(2));

        mvc.perform(get("/sets").param("onSale", "true").param("size", "60"))
                .andExpect(jsonPath("$.content[0].oldPrice").isNumber());
    }

    @Test
    void setDetailsAndMissingSet() throws Exception {
        mvc.perform(get("/sets/at-at-75313")).andExpect(status().isOk())
                .andExpect(jsonPath("$.set.pieces").value(6785))
                .andExpect(jsonPath("$.related.length()").value(7));
        mvc.perform(get("/sets/nope")).andExpect(status().isNotFound());
    }

    @Test
    void registerQuoteCheckoutAndReview() throws Exception {
        var auth = json.readTree(mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Anna","lastName":"B","email":"anna@test.dev","password":"supersecret"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        String token = "Bearer " + auth.get("token").asString();

        long setId = json.readTree(mvc.perform(get("/sets/porsche-963-76916"))
                .andReturn().getResponse().getContentAsString()).get("set").get("id").asLong();

        mvc.perform(post("/cart/quote").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"setId\":%d,\"quantity\":2}],\"promoCode\":\"brick10\"}".formatted(setId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(49.98))
                .andExpect(jsonPath("$.discount").value(5.0))
                .andExpect(jsonPath("$.shipping").value(4.99))
                .andExpect(jsonPath("$.total").value(49.97));

        var checkout = """
                {"items":[{"setId":%d,"quantity":2}],"fullName":"Anna B","phone":"+100","country":"DE",
                 "city":"Berlin","street":"Main 1","postalCode":"10115","deliveryMethod":"courier",
                 "cardNumber":"4242 4242 4242 4242"}
                """.formatted(setId);
        mvc.perform(post("/orders").contentType(MediaType.APPLICATION_JSON).content(checkout))
                .andExpect(status().isUnauthorized());

        JsonNode order = json.readTree(mvc.perform(post("/orders").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(checkout))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("order");
        assertThat(order.get("number").asString()).startsWith("BH-");
        assertThat(order.get("paymentLast4").asString()).isEqualTo("4242");
        assertThat(order.get("status").asString()).isEqualTo("PAID");

        mvc.perform(get("/orders").header("Authorization", token))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/sets/porsche-963-76916"))
                .andExpect(jsonPath("$.set.stock").value(58));

        mvc.perform(post("/sets/porsche-963-76916/reviews").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"title\":\"Great\",\"body\":\"Built it in one evening\"}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/sets/porsche-963-76916"))
                .andExpect(jsonPath("$.set.rating").value(5.0))
                .andExpect(jsonPath("$.set.reviewCount").value(1));
    }

    @Test
    void overStockCheckoutIsRejectedAndAdminIsProtected() throws Exception {
        var token = "Bearer " + json.readTree(mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Ivan\",\"email\":\"ivan@test.dev\",\"password\":\"supersecret\"}"))
                .andReturn().getResponse().getContentAsString()).get("token").asString();
        long setId = json.readTree(mvc.perform(get("/sets/titanic-10294"))
                .andReturn().getResponse().getContentAsString()).get("set").get("id").asLong();

        mvc.perform(post("/orders").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"setId":%d,"quantity":10}],"fullName":"I","phone":"1","country":"DE",
                                 "city":"B","street":"S","postalCode":"1","deliveryMethod":"pickup","cardNumber":"4242424242424242"}
                                """.formatted(setId)))
                .andExpect(status().isUnprocessableContent());

        mvc.perform(post("/admin/sets").header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void responsesFollowAcceptLanguage() throws Exception {
        mvc.perform(get("/sets/at-at-75313").header("Accept-Language", "sk"))
                .andExpect(jsonPath("$.description").value(org.hamcrest.Matchers.startsWith("Obrovský kráčajúci stroj")));
        mvc.perform(get("/sets/at-at-75313").header("Accept-Language", "cs-CZ,cs;q=0.9"))
                .andExpect(jsonPath("$.description").value(org.hamcrest.Matchers.startsWith("Obrovský kráčející stroj")));
        mvc.perform(get("/sets/at-at-75313").header("Accept-Language", "de"))
                .andExpect(jsonPath("$.description").value(org.hamcrest.Matchers.startsWith("A huge Ultimate Collector")));
        mvc.perform(get("/themes").header("Accept-Language", "ru"))
                .andExpect(jsonPath("$[?(@.slug=='star-wars')].tagline").value("Далёкая-далёкая галактика из кубиков"));
        mvc.perform(get("/sets/nope").header("Accept-Language", "ru"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Набор не найден"));
        mvc.perform(post("/auth/register").header("Accept-Language", "cs").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"\",\"email\":\"x@test.dev\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Zkontrolujte zvýrazněná pole"))
                .andExpect(jsonPath("$.errors.password").value("Heslo musí mít alespoň 8 znaků"));
    }

    @Test
    void loginWithWrongPasswordFails() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@brickhouse.dev\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@brickhouse.dev\",\"password\":\"admin12345\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"));
    }
}
